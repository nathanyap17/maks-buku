"""Per-IP rate limits. The API is public and spends real ILMU credit."""

import os
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

RATE_LIMIT = 10  # ILMU-backed posts per minute per IP
RATE_WINDOW = 60.0

_post_times: dict[str, deque[float]] = defaultdict(deque)


def client_key(request: Request) -> str:
    """Rate-limit key. On Cloud Run the direct peer is Google's proxy, so use the
    last X-Forwarded-For entry (the original client) when present."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded.strip():
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "?"


def check_rate(request: Request, kind: str = "", factor: float = 1) -> None:
    """Each kind has its own budget: RATE_LIMIT x factor per minute."""
    now = time.monotonic()
    times = _post_times[f"{kind}:{client_key(request)}"]
    while times and now - times[0] > RATE_WINDOW:
        times.popleft()
    if len(times) >= int(os.getenv("RATE_LIMIT", str(RATE_LIMIT))) * factor:
        raise HTTPException(429, "Too many requests. Please wait a minute. 请等一分钟再试。")
    times.append(now)


def check_write(request: Request) -> None:
    """Edits, sharing and friends: cheap, but still capped. Also slows guessing of invite codes."""
    check_rate(request, "write", 3)
