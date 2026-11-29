"""Guards for a public demo: security headers, a per-client rate limit on the endpoints that spend API credits,
and safe serving of the built frontend."""

import threading
import time
from collections import defaultdict, deque
from pathlib import Path

from fastapi import Request
from fastapi.responses import JSONResponse

CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",  # Motion animates inline styles
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
])
HEADERS = {
    "Content-Security-Policy": CSP,
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}

# Requests per minute per client, for endpoints that call paid models.
LIMITS = {"/api/redraw": 6, "/api/compare": 10, "/api/explain": 12, "/api/sources": 30, "/api/speak": 90, "/api/convert": 20}
_hits: defaultdict[tuple[str, str], deque[float]] = defaultdict(deque)
_lock = threading.Lock()


def _allowed(client: str, path: str) -> bool:
    limit = LIMITS.get(path)
    if limit is None:
        return True
    now = time.monotonic()
    with _lock:
        hits = _hits[(client, path)]
        while hits and now - hits[0] > 60:
            hits.popleft()
        if len(hits) >= limit:
            return False
        hits.append(now)
        if len(_hits) > 10_000:  # forget idle clients
            for key in [k for k, v in _hits.items() if not v or now - v[-1] > 60]:
                del _hits[key]
        return True


def client_ip(request: Request) -> str:
    """The visitor's address behind Render's proxy (Cloudflare in front of it), or the direct peer locally."""
    h = request.headers
    forwarded = h.get("x-forwarded-for", "").split(",")[0].strip()
    return h.get("true-client-ip") or h.get("cf-connecting-ip") or forwarded or (request.client.host if request.client else "unknown")


async def guard(request: Request, call_next):
    client = client_ip(request)
    if request.method == "POST" and not _allowed(client, request.url.path):
        response = JSONResponse({"detail": "Too many requests. Please wait a minute."}, status_code=429)
    else:
        response = await call_next(request)
    for name, value in HEADERS.items():
        response.headers.setdefault(name, value)
    return response


def safe_file(root: Path, path: str) -> Path | None:
    """The file under root that the URL path names, or None if it does not exist or would leave root."""
    base = root.resolve()
    target = (base / path).resolve()
    return target if target.is_file() and target.is_relative_to(base) else None
