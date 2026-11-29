"""Tiny disk cache: one JSON file per request hash. F13 drawings take 20-70 s; a demo must never wait twice."""

import hashlib
import json
from collections.abc import Callable
from typing import Any

from .config import CACHE


def cached(namespace: str, request: Any, compute: Callable[[], Any]) -> tuple[Any, bool]:
    """Return (value, was_cached). The key is a hash of the namespace and the JSON-serialisable request."""
    key = hashlib.sha256(json.dumps([namespace, request], sort_keys=True).encode()).hexdigest()[:32]
    path = CACHE / namespace / f"{key}.json"
    if path.exists():
        return json.loads(path.read_text()), True
    value = compute()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value))
    return value, False
