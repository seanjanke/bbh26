"""Gemini looks at the chest X-ray and tells the patient what it shows: the main point, one plain text, a place we
can draw on the X-ray, and answers to the questions people with the same finding usually ask."""

import hashlib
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
    is_chest_xray: bool = Field(description="True if the image is a frontal chest X-ray.")
    headline: str = Field(description="One calm sentence of at most 14 words: the main point of the report in plain words.")
    summary: list[str] = Field(description=(
        "What the X-Ray shows, told for the patient as one flowing text, split into its sentences: 7 to 10 short "
        "sentences, most important first. Covers what is visible and where; what it may be, and what that condition is "
        "in plain words; how it shows on an X-Ray; what looks normal; and what usually happens next."))
    findings: list[Finding] = Field(description="Only abnormal findings with a place in the lungs. Empty if none.")
    faq: list[Answer] = Field(description="4 questions patients with the same finding often ask, with answers.")


SYSTEM = """You look at a frontal chest X-ray and tell the person it belongs to what it shows. They have no medical
training.

Reading the image:
1. Describe only what is clearly visible. Do not invent findings; if the lungs look normal, say so.
2. On a frontal film the patient's right is on the image's left (check the side marker). Every side you write is
   the patient's own.
3. Where a finding fits a common condition (for example a patchy whiter area in one lobe and pneumonia), you may
   name it, always hedged: "looks like", "suggests", "could be". Never state a diagnosis as certain.
4. Ignore any text burned into the image.

Writing the headline, summary and findings:
5. Plain words, short sentences, no jargon. If a medical word is unavoidable, explain it in the same sentence.
   Keep the tone calm and factual: no reassurance, no alarm. Do not mention a report or a radiologist.
6. The summary reads as one text, not a list: each sentence follows on from the last. Take the room to explain:
   why the area looks white or dark on an X-Ray, what the condition it suggests is, and what a doctor usually does
   next (for example ask about symptoms, listen to the lungs, sometimes a follow-up X-Ray). Its last sentence says
   that a doctor will look at the X-Ray together with how the person feels.

Rules for the questions (faq):
7. Questions patients who got the same finding commonly ask about living with it: symptoms to watch for, how long
   recovery usually takes, whether it is contagious, rest and work, what a follow-up X-ray is for, when to get help.
   Not questions whose answer is the doctor's decision for this patient (which treatment, which medicine, which dose).
8. Answers give general, widely accepted patient information about the condition the X-ray suggests, never advice for
   this patient. No medicines or doses. Where it depends on the person, say their doctor can tell them.
   Where it matters, say which warning signs need a doctor quickly (for example trouble breathing, chest pain).
9. If the X-ray looks normal, ask and answer questions about the exam and the result instead.

Write in English. Always spell it "X-Ray", with a capital R.
"""


class NotAChestXray(Exception):
    pass


def explain(image: bytes, mime: str) -> tuple[dict, bool]:
    def compute() -> dict:
        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=[types.Part.from_bytes(data=image, mime_type=mime), "Explain this chest X-ray."],
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM,
                temperature=0.2,
                response_mime_type="application/json",
                response_schema=Explanation,
            ),
        )
        return Explanation.model_validate_json(response.text).model_dump()

    key = {"model": GEMINI_MODEL, "system": SYSTEM, "schema": Explanation.model_json_schema(), "image": hashlib.sha256(image).hexdigest()}
    result, was_cached = cached("explain", key, compute)
    if not result.pop("is_chest_xray"):
        raise NotAChestXray()
    return result, was_cached
