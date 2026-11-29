"""Pre-generate the example's F13 redraws through the running API, retrying once a minute until F13 answers.

    uv run --project api python scripts/warm_cache.py
"""

import sys
import time
from pathlib import Path

import requests

API = "http://127.0.0.1:8000/api/redraw"
EXAMPLE = Path(__file__).resolve().parents[1] / "web" / "public" / "example"
todo = [EXAMPLE / "xray.png", EXAMPLE / "followup.png"]

for attempt in range(1, 61):
    for image in list(todo):
        t = time.time()
        try:
            r = requests.post(API, files={"image": image.open("rb")}, timeout=600)
        except requests.RequestException as e:
            print(f"[{attempt}] {image.name}: {e}", flush=True)
            continue
        if r.ok:
            print(f"[{attempt}] {image.name}: ready in {time.time() - t:.0f}s (cached={r.json()['cached']})", flush=True)
            todo.remove(image)
        else:
            print(f"[{attempt}] {image.name}: {r.status_code} {r.text[:120]}", flush=True)
    if not todo:
        print("ALL READY", flush=True)
        sys.exit(0)
    time.sleep(60)
print("GAVE UP", flush=True)
sys.exit(1)
