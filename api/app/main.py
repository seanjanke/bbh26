"""HTTP API. The browser never talks to F13 or Gemini directly: keys stay on the server."""

import base64
import hashlib
import logging

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import compare as comparer
from . import explain as explainer
from . import f13
from . import read as reader
from .security import guard, safe_file
from . import sources as sourcer
from . import voice
from .cache import cached
from .config import ASSETS, ROOT
from .svgparts import parts, tag_parts

app = FastAPI(title="X-ray explainer API", docs_url=None, redoc_url=None, openapi_url=None)
app.middleware("http")(guard)
log = logging.getLogger("uvicorn.error")

MAX_IMAGE = 15_000_000
LANGUAGES = {"en", "de", "tr", "ar", "uk", "pl", "es", "fr"}


def read_image(upload: UploadFile) -> bytes:
    data = upload.file.read(MAX_IMAGE + 1)
    if len(data) > MAX_IMAGE:
        raise HTTPException(413, "File is too large (max 15 MB).")
    return data


def language(code: str) -> str:
    if code not in LANGUAGES:
        raise HTTPException(400, "Unsupported language.")
    return code


def failed(service: str, error: Exception) -> HTTPException:
    """Log the details, tell the client only which service failed."""
    log.warning("%s failed: %s", service, error)
    return HTTPException(502, f"{service} could not answer right now. Please try again.")

LOBES_PROMPT = "die menschliche Lunge mit Lungenlappen, beschriftet"  # gives one named shape per lobe


@app.post("/api/redraw")
def redraw(image: UploadFile = File(...)):
    data = read_image(image)
    try:
        jpeg, w, h = f13.prepare_image(data)
    except Exception:
        raise HTTPException(400, "This file is not an image we can read.")
    try:
        svg, was_cached = f13.redraw(jpeg)
    except f13.F13Error as e:
        raise failed("F13", e)
    tagged = tag_parts(svg, "xr")
    return {"svg": tagged, "parts": parts(tagged), "width": w, "height": h, "cached": was_cached,
            "image": "data:image/jpeg;base64," + base64.b64encode(jpeg).decode()}


@app.post("/api/read")
def read(report: UploadFile = File(...)):
    data = read_image(report)
    mime = reader.kind(data)
    if not mime:
        raise HTTPException(400, "Please upload a photo, screenshot or PDF of your report.")
    try:
        text, was_cached = reader.read(data, mime)
    except reader.NotAReport:
        raise HTTPException(422, "This does not look like a radiology report. Try a sharper photo of the page.")
    except Exception as e:
        raise failed("Gemini", e)
    return {"text": text, "cached": was_cached}


class ExplainRequest(BaseModel):
    report: str
    language: str = "en"


@app.post("/api/explain")
def explain(req: ExplainRequest):
    if not req.report.strip():
        raise HTTPException(400, "The report is empty.")
    if len(req.report) > 8000:
        raise HTTPException(413, "The report is too long (max 8,000 characters).")
    try:
        result, was_cached = explainer.explain(req.report, language(req.language))
    except HTTPException:
        raise
    except Exception as e:
        raise failed("Gemini", e)
    return {**result, "cached": was_cached}


@app.get("/api/lobes")
def lobes():
    asset = ASSETS / "lobes.svg"
    svg = asset.read_text() if asset.exists() else f13.diagram(LOBES_PROMPT)[0]
    tagged = tag_parts(svg, "lb")
    return {"svg": tagged, "parts": parts(tagged)}


@app.post("/api/compare")
def compare(current: UploadFile = File(...), earlier: UploadFile = File(...)):
    a, b = read_image(current), read_image(earlier)
    key = {"v": 2, "current": hashlib.sha256(a).hexdigest(), "earlier": hashlib.sha256(b).hexdigest()}
    try:
        result, _ = cached("compare", key, lambda: comparer.compare(a, b))
    except Exception as e:
        log.warning("compare failed: %s", e)
        raise HTTPException(400, "These two images could not be compared.")
    return result


class SpeakRequest(BaseModel):
    text: str
    language: str = "en"


@app.post("/api/speak")
def speak(req: SpeakRequest):
    text = req.text.strip()
    if not text or len(text) > 1200:
        raise HTTPException(400, "Text must be 1 to 1,200 characters.")
    try:
        audio, was_cached = voice.speak(text, language(req.language))
    except voice.VoiceError as e:
        raise failed("Gradium", e)
    return Response(audio, media_type="audio/wav", headers={"Cache-Control": "max-age=86400", "X-Cached": str(was_cached).lower()})


@app.get("/api/voices")
def voices():
    return {"languages": list(voice.VOICES)}


class SourcesRequest(BaseModel):
    topic: str
    language: str = "en"


@app.post("/api/sources")
def sources(req: SourcesRequest):
    if not req.topic.strip() or len(req.topic) > 200:
        raise HTTPException(400, "Topic must be 1 to 200 characters.")
    try:
        found, was_cached = sourcer.find(req.topic.strip(), language(req.language))
    except sourcer.SourcesError as e:
        raise failed("Tavily", e)
    return {"sources": found, "cached": was_cached}


@app.get("/api/health")
def health():
    return {"ok": True}


# In production the API also serves the built frontend.
DIST = ROOT / "web" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa(path: str):
        return FileResponse(safe_file(DIST, path) or DIST / "index.html")
