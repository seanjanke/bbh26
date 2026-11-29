"""HTTP API. The browser never talks to F13 or Gemini directly: keys stay on the server."""

import base64
import hashlib

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import compare as comparer
from . import explain as explainer
from . import f13
from .cache import cached
from .config import ASSETS, ROOT
from .svgparts import parts, tag_parts

app = FastAPI(title="X-ray explainer API")

LOBES_PROMPT = "die menschliche Lunge mit Lungenlappen, beschriftet"  # gives one named shape per lobe


@app.post("/api/redraw")
def redraw(image: UploadFile = File(...)):
    data = image.file.read()
    if len(data) > 15_000_000:
        raise HTTPException(413, "Image is too large (max 15 MB).")
    try:
        jpeg, w, h = f13.prepare_image(data)
    except Exception:
        raise HTTPException(400, "This file is not an image we can read.")
    try:
        svg, was_cached = f13.redraw(jpeg)
    except f13.F13Error as e:
        raise HTTPException(502, str(e))
    tagged = tag_parts(svg, "xr")
    return {"svg": tagged, "parts": parts(tagged), "width": w, "height": h, "cached": was_cached,
            "image": "data:image/jpeg;base64," + base64.b64encode(jpeg).decode()}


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
        result, was_cached = explainer.explain(req.report, req.language)
    except Exception as e:
        raise HTTPException(502, f"Gemini failed: {e}")
    return {**result, "cached": was_cached}


@app.get("/api/lobes")
def lobes():
    asset = ASSETS / "lobes.svg"
    svg = asset.read_text() if asset.exists() else f13.diagram(LOBES_PROMPT)[0]
    tagged = tag_parts(svg, "lb")
    return {"svg": tagged, "parts": parts(tagged)}


@app.post("/api/compare")
def compare(first: UploadFile = File(...), second: UploadFile = File(...)):
    a, b = first.file.read(), second.file.read()
    key = {"a": hashlib.sha256(a).hexdigest(), "b": hashlib.sha256(b).hexdigest()}
    try:
        result, _ = cached("compare", key, lambda: comparer.compare(a, b))
    except Exception:
        raise HTTPException(400, "These two images could not be compared.")
    return result


@app.get("/api/health")
def health():
    return {"ok": True}


# In production the API also serves the built frontend.
DIST = ROOT / "web" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa(path: str):
        file = DIST / path
        return FileResponse(file if path and file.is_file() else DIST / "index.html")
