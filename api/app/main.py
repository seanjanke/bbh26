"""HTTP API. The browser never talks to F13 or Gemini directly: keys stay on the server."""

import base64
import hashlib
import logging

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import compare as comparer
from . import dicom
from . import explain as explainer
from . import f13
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
MAX_DICOM = 60_000_000  # DICOM files are often uncompressed 16-bit, so much larger than a PNG
LANGUAGES = {"en", "de", "tr", "ar", "uk", "pl", "es", "fr"}


def read_image(upload: UploadFile, limit: int = MAX_IMAGE) -> bytes:
    data = upload.file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, f"File is too large (max {limit // 1_000_000} MB).")
    return data


def kind(data: bytes) -> str | None:
    """The file's real type, from its first bytes: never trust the name or the browser's label."""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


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


@app.post("/api/explain")
def explain(image: UploadFile = File(...)):
    data = read_image(image)
    mime = kind(data)
    if not mime:
        raise HTTPException(400, "Please upload a PNG, JPEG or WebP image of your X-Ray.")
    try:
        result, was_cached = explainer.explain(data, mime)
    except explainer.NotAChestXray:
        raise HTTPException(422, "This does not look like a chest X-Ray.")
    except Exception as e:
        raise failed("Gemini", e)
    return {**result, "cached": was_cached}


@app.post("/api/convert")
def convert(file: UploadFile = File(...)):
    """A DICOM file from the hospital, as a PNG the browser can show and the other endpoints accept.
    Only the pixels are kept; nothing is cached or written to disk."""
    data = read_image(file, MAX_DICOM)
    try:
        png = dicom.to_png(data)
    except dicom.NotDicom:
        raise HTTPException(400, "This file is not a DICOM image we can read.")
    return Response(png, media_type="image/png", headers={"Cache-Control": "no-store"})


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
