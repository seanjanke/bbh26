"""F13 Espresso client: text or a reference image in, one SVG out."""

import base64
import io
import time

from openai import APIStatusError, OpenAI
from PIL import Image

from .cache import cached
from .config import ESPRESSO_API_KEY, ESPRESSO_BASE_URL

_client = OpenAI(base_url=ESPRESSO_BASE_URL, api_key=ESPRESSO_API_KEY or "missing", timeout=300, max_retries=0)
RETRYABLE = {429, 502, 504}


class F13Error(RuntimeError):
    pass


def _draw(content, **extra) -> str:
    for attempt in range(4):
        try:
            completion = _client.chat.completions.create(
                model="espresso", messages=[{"role": "user", "content": content}], extra_body=extra)
            return completion.choices[0].message.content or ""
        except APIStatusError as e:
            if e.status_code in RETRYABLE and attempt < 3:
                time.sleep(2 ** attempt)
                continue
            raise F13Error(f"F13 {e.status_code}: {e.message}") from e
    raise F13Error("F13 did not answer")


def prepare_image(data: bytes, side: int = 1024) -> tuple[bytes, int, int]:
    """Grayscale, longest side 1024, both sides a multiple of 16 so F13's frame matches ours exactly."""
    im = Image.open(io.BytesIO(data)).convert("L")
    scale = side / max(im.size)
    w, h = (max(16, round(v * scale / 16) * 16) for v in im.size)
    im = im.resize((w, h), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, "JPEG", quality=90)
    return out.getvalue(), w, h


def redraw(image_jpeg: bytes, what: str = "a chest X-ray, front view") -> tuple[str, bool]:
    """F13 redraws the X-ray itself. No labels: F13's labels on X-rays are anatomically unreliable."""
    b64 = base64.b64encode(image_jpeg).decode()
    content = [{"type": "text", "text": what},
               {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}}]
    return cached("redraw", {"what": what, "image": b64}, lambda: _draw(content))


def diagram(prompt: str) -> tuple[str, bool]:
    return cached("diagram", {"prompt": prompt}, lambda: _draw(prompt))
