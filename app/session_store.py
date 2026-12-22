"""
app/session_store.py — In-process session store for admin sessions.

Stores short-lived session tokens in memory (or Redis if REDIS_URL is set).
Each token maps to {"created_at": <unix timestamp>} and expires after SESSION_TTL seconds.

For single-process deployments (one gunicorn worker, local dev) the in-memory
store is fine.  For multi-worker / multi-instance deployments set REDIS_URL
and the Redis backend is used instead so all workers share session state.
"""

import os
import secrets
import time
import threading
from typing import Optional

SESSION_TTL = int(os.environ.get("ADMIN_SESSION_TTL", "3600"))  # 1 hour default


# ── Redis backend (optional) ──────────────────────────────────────────────────

def _get_redis():
    url = os.environ.get("REDIS_URL", "").strip()
    if not url:
        return None
    try:
        import redis
        r = redis.from_url(url, decode_responses=True)
        r.ping()
        return r
    except Exception:
        return None


_redis = _get_redis()


# ── In-memory fallback ────────────────────────────────────────────────────────

_store: dict[str, float] = {}   # token -> created_at
_lock = threading.Lock()


def _memory_set(token: str) -> None:
    with _lock:
        _store[token] = time.time()


def _memory_get(token: str) -> bool:
    with _lock:
        created = _store.get(token)
        if created is None:
            return False
        if time.time() - created > SESSION_TTL:
            del _store[token]
            return False
        return True


def _memory_delete(token: str) -> None:
    with _lock:
        _store.pop(token, None)


# ── Public API ────────────────────────────────────────────────────────────────

def create_session() -> str:
    """Generate a new session token, persist it, and return it."""
    token = secrets.token_hex(32)
    if _redis:
        _redis.setex(f"admin_session:{token}", SESSION_TTL, "1")
    else:
        _memory_set(token)
    return token


def validate_session(token: str) -> bool:
    """Return True if the token exists and has not expired."""
    if not token:
        return False
    if _redis:
        return bool(_redis.get(f"admin_session:{token}"))
    return _memory_get(token)


def revoke_session(token: str) -> None:
    """Invalidate a session token (logout)."""
    if not token:
        return
    if _redis:
        _redis.delete(f"admin_session:{token}")
    else:
        _memory_delete(token)
