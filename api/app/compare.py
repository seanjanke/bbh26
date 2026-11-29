"""What changed between an earlier X-ray and the current one, of the same person.

1. Bring both films to the same size and the same brightness range.
2. Align the earlier film onto the current one (OpenCV ECC, affine: shift, rotation, scale, shear).
3. Subtract: where did the image get darker (more air, clearer) or whiter (denser) since then?
4. Return the changed areas as SVG paths in the current film's frame, which is also the frame of
   its F13 redraw. The page clips them to the shapes F13 named "lung" and measures them per lung.

This measures brightness, not disease. Exposure, breathing and position also change brightness.
"""

import io

import cv2
import numpy as np
from PIL import Image


def _load(data: bytes, size: tuple[int, int] | None = None, side: int = 1024) -> np.ndarray:
    im = Image.open(io.BytesIO(data)).convert("L")
    if size is None:
        scale = side / max(im.size)
        size = tuple(max(16, round(v * scale / 16) * 16) for v in im.size)
    return np.asarray(im.resize(size, Image.LANCZOS), dtype=np.float32)


def _normalize(img: np.ndarray, ref: np.ndarray) -> np.ndarray:
    """Linear map so the 5th and 95th brightness percentiles match the reference film."""
    a5, a95 = np.percentile(img, (5, 95))
    b5, b95 = np.percentile(ref, (5, 95))
    gain = (b95 - b5) / max(a95 - a5, 1e-3)
    return np.clip((img - a5) * gain + b5, 0, 255).astype(np.float32)


def _align(moving: np.ndarray, fixed: np.ndarray) -> tuple[np.ndarray, float]:
    """Affine ECC on half-size blurred copies, then applied at full size."""
    small = lambda x: cv2.GaussianBlur(cv2.resize(x, None, fx=0.5, fy=0.5), (0, 0), 3)
    warp = np.eye(2, 3, dtype=np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6)
    try:
        corr, warp = cv2.findTransformECC(small(fixed), small(moving), warp, cv2.MOTION_AFFINE, criteria, None, 5)
    except cv2.error:
        corr = 0.0
    warp[:, 2] *= 2  # translation back to full size
    h, w = fixed.shape
    aligned = cv2.warpAffine(moving, warp, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                             borderMode=cv2.BORDER_REFLECT)
    return aligned, float(corr)


def _paths(mask: np.ndarray, min_area: float) -> str:
    contours, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    out = []
    for c in contours:
        if cv2.contourArea(c) < min_area:
            continue
        c = cv2.approxPolyDP(c, 1.2, True).reshape(-1, 2)
        if len(c) >= 3:
            out.append("M" + " ".join(f"{x},{y}" for x, y in c) + "Z")
    return " ".join(out)


def compare(current: bytes, earlier: bytes, threshold: float = 18.0) -> dict:
    a = _load(current)
    h, w = a.shape
    b = _normalize(_load(earlier, (w, h)), a)
    b, corr = _align(b, a)
    delta = cv2.GaussianBlur(a - b, (0, 0), 6)  # > 0: whiter (denser) now than before

    # Changed regions, not specks: close the gaps that ribs leave, then drop what is small.
    close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
    opening = np.ones((7, 7), np.uint8)
    min_area = 0.002 * w * h
    layers = []
    for direction, sign in (("clearer", -1), ("denser", 1)):
        for level in (1, 2, 3):
            mask = ((sign * delta) > threshold * level).astype(np.uint8)
            mask = cv2.morphologyEx(cv2.morphologyEx(mask, cv2.MORPH_CLOSE, close), cv2.MORPH_OPEN, opening)
            d = _paths(mask, min_area / level)
            if d:
                layers.append({"direction": direction, "level": level, "d": d})
    return {"width": w, "height": h, "alignment": round(corr, 3), "threshold": threshold, "layers": layers}
