"""Settings, read once from the repo-root .env."""

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
API_DIR = ROOT / "api"
ASSETS = API_DIR / "assets"
CACHE = API_DIR / "cache"

load_dotenv(ROOT / ".env")

ESPRESSO_API_KEY = os.environ.get("ESPRESSO_API_KEY", "")
ESPRESSO_BASE_URL = os.environ.get("ESPRESSO_BASE_URL", "https://ls-espresso-openai-yezmxbhcwq-ew.a.run.app/v1")
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-4-hydrogen")
GRADIUM_API_KEY = os.environ.get("GRADIUM_API_KEY", "")
TAVILY_API_KEY = os.environ.get("TAVILY_API_KEY", "")
