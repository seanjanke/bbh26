"""DICOM, the format hospitals store and hand out X-Rays in, turned into a plain PNG.

Only the pixels are used. A DICOM file also carries the patient's name, birth date and IDs; none of that is read
on purpose, logged, stored or returned.
"""

import io

import numpy as np
from PIL import Image
from pydicom import dcmread
from pydicom.pixels import apply_modality_lut, apply_voi_lut

MAX_SIDE = 2048
MAX_PIXELS = 30_000_000  # per frame; larger than any X-Ray detector, small enough for the server's memory


class NotDicom(ValueError):
    pass


def is_dicom(data: bytes) -> bool:
    """A DICOM file has a 128-byte preamble and then the letters DICM."""
    return len(data) > 132 and data[128:132] == b"DICM"


def to_png(data: bytes) -> bytes:
    if not is_dicom(data):
        raise NotDicom("No DICM marker.")
    try:
        ds = dcmread(io.BytesIO(data))
        if int(ds.Rows) * int(ds.Columns) > MAX_PIXELS or int(getattr(ds, "NumberOfFrames", 1) or 1) > 4:
            raise NotDicom("Too large, or a series rather than one X-Ray.")
        pixels = ds.pixel_array
    except NotDicom:
        raise
    except Exception as e:  # not DICOM after all, no image in it, or a compression we can't decode
        raise NotDicom("No readable image in this file.") from e

    frames = int(getattr(ds, "NumberOfFrames", 1) or 1)
    if frames > 1:
        pixels = pixels[0]
    photometric = str(getattr(ds, "PhotometricInterpretation", "MONOCHROME2")).upper()

    window = None
    if pixels.ndim == 3:  # colour: pydicom hands back RGB; use its brightness
        img = pixels[..., :3].astype(np.float32) @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    else:
        img = apply_modality_lut(pixels, ds).astype(np.float32, copy=False)
        if "VOILUTSequence" in ds:  # a lookup table from the scanner: apply it, then use its full output
            img = apply_voi_lut(img, ds, index=0).astype(np.float32, copy=False)
            window = (float(img.min()), float(img.max()))
        elif "WindowCenter" in ds and "WindowWidth" in ds:  # the brightness/contrast the radiographer chose
            center, width = (float(_first(ds.WindowCenter)), float(_first(ds.WindowWidth)))
            if width > 0:
                window = (center - width / 2, center + width / 2)

    # No window in the file: spread the middle 98 % of values, so a few extreme pixels don't wash it out.
    lo, hi = window or np.percentile(img, [1, 99])
    if hi <= lo:
        hi = lo + 1
    img = np.clip((img - lo) / (hi - lo), 0, 1)
    if photometric == "MONOCHROME1":  # stored inverted: bone dark, air light
        img = 1 - img

    out = Image.fromarray((img * 255).round().astype(np.uint8))
    if max(out.size) > MAX_SIDE:
        out.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    out.save(buf, format="PNG")
    return buf.getvalue()


def _first(value):
    """Window values can be a list (several presets); the first is the default."""
    try:
        return value[0]
    except (TypeError, IndexError):
        return value
