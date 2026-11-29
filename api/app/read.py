"""Gemini reads the report from a photo, screenshot or PDF, so patients never have to type it."""

import hashlib

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from .cache import cached
from .config import GEMINI_API_KEY, GEMINI_MODEL


class Reading(BaseModel):
    is_report: bool = Field(description="True if the file shows a radiology report (findings or impression of an imaging exam).")
    text: str = Field(description="The report's findings and impression, copied word for word. Empty if is_report is false.")


SYSTEM = """You transcribe a radiology report from a photo, screenshot or PDF.

Rules:
1. Copy the report text word for word, in its original language. Do not translate, correct, summarise or add anything.
2. Keep only the medical content: exam, technique, findings, impression. Leave out letterheads, addresses,
   signatures, page numbers and contact details.
3. Replace any patient name, date of birth, address, insurance or ID number left in that content with [removed].
4. Keep the report's paragraphs as separate lines.
5. If the file is not a radiology report, set is_report to false.
"""


class NotAReport(Exception):
    pass


def kind(data: bytes) -> str | None:
    """The file's real type, from its first bytes: never trust the name or the browser's label."""
    if data.startswith(b"%PDF-"):
        return "application/pdf"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def read(data: bytes, mime: str) -> tuple[str, bool]:
    def compute() -> dict:
        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=[types.Part.from_bytes(data=data, mime_type=mime), "Transcribe this report."],
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM,
                temperature=0,
                response_mime_type="application/json",
                response_schema=Reading,
            ),
        )
        return Reading.model_validate_json(response.text).model_dump()

    key = {"model": GEMINI_MODEL, "system": SYSTEM, "file": hashlib.sha256(data).hexdigest()}
    result, was_cached = cached("read", key, compute)
    if not result["is_report"] or not result["text"].strip():
        raise NotAReport()
    return result["text"].strip(), was_cached
