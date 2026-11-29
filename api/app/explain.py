"""Gemini turns the radiologist's report into the three formats that help patients understand it:
plain language, a glossary and a location we can show on the drawing (van der Mee et al., Eur Radiol 2025)."""

from typing import Literal

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from .cache import cached
from .config import GEMINI_API_KEY, GEMINI_MODEL

Side = Literal["right", "left", "both", "none"]
Lobe = Literal["upper", "middle", "lower", "lingula", "whole", "none"]


class Sentence(BaseModel):
    original: str = Field(description="One sentence of the report, copied exactly.")
    plain: str = Field(description="The same sentence in plain words a 12-year-old understands.")
    kind: Literal["finding", "normal", "other"] = Field(
        description="finding: something abnormal. normal: the report says this part looks normal. other: technique, advice, follow-up.")


class Term(BaseModel):
    term: str = Field(description="A medical term exactly as it appears in the report.")
    plain: str = Field(description="What it means, in one or two short sentences.")


class Finding(BaseModel):
    title: str = Field(description="2 to 6 plain words, e.g. 'Inflamed area in the right lung'.")
    side: Side = Field(description="Patient's side, as the report states it.")
    lobe: Lobe = Field(description="Lobe the report names. 'none' if the report gives no lobe.")
    zone: Literal["upper", "middle", "lower", "none"] = Field(description="Height in the lung: from the lobe or the report's words.")
    plain: str = Field(description="One or two sentences: what the radiologist saw there, in plain words.")
    medical_name: str = Field(description="The condition or finding as the report names it, in English, e.g. 'pneumonia' or 'lung consolidation'. Used to look up trusted sources.")
    medical_name_local: str = Field(description="The same name as a patient would search for it in the language given, e.g. 'Lungenentzündung' for German.")


class Explanation(BaseModel):
    headline: str = Field(description="One calm sentence of at most 14 words: the main point of the report in plain words.")
    sentences: list[Sentence]
    terms: list[Term]
    findings: list[Finding] = Field(description="Only abnormal findings with a place in the lungs. Empty if none.")
    questions: list[str] = Field(description="Three short questions the patient could ask their doctor.")


SYSTEM = """You explain a radiology report to the patient it belongs to. They have no medical training.

Rules:
1. Explain only what the report says. Never add a finding, cause, diagnosis, prognosis or treatment that is not in it.
2. The radiologist may name a condition (for example "consistent with pneumonia"). Then you may name it too, with the
   same certainty: "suggests", "consistent with" and "possible" are not "is".
3. Plain words, short sentences, no jargon in the plain text. Keep the tone calm and factual: no reassurance, no alarm.
4. Sides are always the patient's own right and left, as the report states them.
5. terms: every medical term in the report a layperson would not know, each copied exactly as written.
6. Normal findings ("no pleural effusion") are sentences too; explain that they are normal.
7. Write all plain text in the language given. Copy `original` and `term` exactly as written in the report.
"""


def explain(report: str, language: str = "en") -> tuple[dict, bool]:
    def compute() -> dict:
        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=f"Language for the plain text: {language}\n\nREPORT:\n{report.strip()}",
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM,
                temperature=0.2,
                response_mime_type="application/json",
                response_schema=Explanation,
            ),
        )
        return Explanation.model_validate_json(response.text).model_dump()

    key = {"model": GEMINI_MODEL, "system": SYSTEM, "schema": Explanation.model_json_schema(), "report": report.strip(), "language": language}
    return cached("explain", key, compute)
