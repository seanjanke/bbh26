"""Gradium reads the explanation aloud. Many patients understand speech better than text, and it frees their eyes
for the drawing. Gradium speaks five languages; the app hides the button for the others."""

import base64
import io
import wave

import httpx

from .cache import cached
from .config import GRADIUM_API_KEY

URL = "https://api.gradium.ai/api/speech/tts"
RATE = 24_000
VOICES = {  # calm library voices, one per supported language
    "en": "Bla6SbVMczYnOhfK",  # Marlowe
    "de": "MxhgvuHuUER7qjmL",  # Jule
    "fr": "0fvH6XAKvA748v2v",  # Tiphaine
    "es": "zQ07ICK7Zqh1EGIq",  # Sibilia
}


class VoiceError(Exception):
    pass


def speak(text: str, language: str) -> tuple[bytes, bool]:
    """Return a mono 24 kHz WAV of the text and whether it came from the cache."""
    voice = VOICES.get(language)
    if not voice:
        raise VoiceError(f"No voice for language '{language}'.")

    def compute() -> str:
        try:
            r = httpx.post(URL, headers={"x-api-key": GRADIUM_API_KEY}, timeout=60,
                           json={"text": text, "voice_id": voice, "output_format": f"pcm_{RATE}", "only_audio": True})
        except httpx.HTTPError as e:
            raise VoiceError(f"Gradium unreachable: {e}") from e
        if r.status_code != 200:
            raise VoiceError(f"Gradium {r.status_code}: {r.text[:200]}")
        out = io.BytesIO()
        with wave.open(out, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(r.content)
        return base64.b64encode(out.getvalue()).decode()

    value, was_cached = cached("speak", {"text": text, "voice": voice, "rate": RATE}, compute)
    return base64.b64decode(value), was_cached
