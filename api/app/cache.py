"""Tiny disk cache: one JSON file per request hash. F13 drawings can take minutes; a demo must never wait twice.

Identical requests that arrive while the first is still running wait for it instead of calling the model again.
"""

import hashlib
import json
import threading
from collections import defaultdict
from collections.abc import Callable
from typing import Any

from .config import CACHE

_locks: defaultdict[str, threading.Lock] = defaultdict(threading.Lock)
_guard = threading.Lock()


def cached(namespace: str, request: Any, compute: Callable[[], Any]) -> tuple[Any, bool]:
    """Return (value, was_cached). The key is a hash of the namespace and the JSON-serialisable request."""
    key = hashlib.sha256(json.dumps([namespace, request], sort_keys=True).encode()).hexdigest()[:32]
    path = CACHE / namespace / f"{key}.json"
    with _guard:
        lock = _locks[key]
    try:
        with lock:
            if path.exists():
                return json.loads(path.read_text()), True
            value = compute()
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(value))
            return value, False
    finally:
        with _guard:  # don't keep a lock per request forever; later requests find the file
            if _locks.get(key) is lock and not lock.locked():
                del _locks[key]
