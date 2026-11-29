"""Gemini turns the radiologist's report into what a patient needs: the main point, one plain text, a place we can
draw on the X-ray, and answers to the questions people with the same finding usually ask."""

from typing import Literal

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from .cache import cached
from .config import GEMINI_API_KEY, GEMINI_MODEL

Side = Literal["right", "left", "both", "none"]
Lobe = Literal["upper", "middle", "lower", "lingula", "whole", "none"]


class Answer(BaseModel):
    question: str = Field(description="A question patients with this finding often ask, in their own words.")
    answer: str = Field(description="A calm, general answer in 2 to 4 short sentences.")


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
    summary: list[str] = Field(description=(
        "The report retold for the patient as one flowing text, split into its sentences: 3 to 6 short sentences, "
        "most important first. Covers what was found, where, what the radiologist thinks it is, what looks normal, "
        "and any follow-up the report mentions."))
    findings: list[Finding] = Field(description="Only abnormal findings with a place in the lungs. Empty if none.")
    faq: list[Answer] = Field(description="4 questions patients with the same finding often ask, with answers.")


SYSTEM = """You explain a radiology report to the patient it belongs to. They have no medical training.

Rules for the headline, summary and findings:
1. Explain only what the report says. Never add a finding, cause, diagnosis, prognosis or treatment that is not in it.
2. The radiologist may name a condition (for example "consistent with pneumonia"). Then you may name it too, with the
   same certainty: "suggests", "consistent with" and "possible" are not "is".
3. Plain words, short sentences, no jargon. If a medical word is unavoidable, explain it in the same sentence.
   Keep the tone calm and factual: no reassurance, no alarm.
4. Sides are always the patient's own right and left, as the report states them.
5. The summary reads as one text, not a list: each sentence follows on from the last.

Rules for the questions (faq):
6. Questions patients who got the same finding commonly ask about living with it: symptoms to watch for, how long
   recovery usually takes, whether it is contagious, rest and work, what a follow-up X-ray is for, when to get help.
   Not questions whose answer is the doctor's decision for this patient (which treatment, which medicine, which dose).
7. Answers give general, widely accepted patient information about the condition the report names, never advice for
   this patient. No medicines or doses. Where it depends on the person, say their doctor can tell them.
   Where it matters, say which warning signs need a doctor quickly (for example trouble breathing, chest pain).
8. If the report is normal, ask and answer questions about the exam and the result instead.

Write everything in the language given.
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
