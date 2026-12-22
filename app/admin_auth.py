"""
app/admin_auth.py — Session-token guard for all /api/admin/* routes.

How it works
────────────
A before_request hook inspects every request whose path starts with
/api/admin/.  The caller must supply a short-lived session token issued by
/api/admin/login in the X-Admin-Token header (or the admin_session cookie).

The hook validates the token against the session store (in-memory or Redis),
NOT against the static ADMIN_SECRET_TOKEN env var.  ADMIN_SECRET_TOKEN is
only ever compared server-side during the login credential check and is never
returned to the client.

Session tokens expire after ADMIN_SESSION_TTL seconds (default 3600 / 1 hour).
"""

import hmac
from flask import request, jsonify

from app.session_store import validate_session


def _constant_time_eq(a: str, b: str) -> bool:
    """Compare two strings in constant time to prevent timing attacks."""
    return hmac.compare_digest(a.encode(), b.encode())


def require_admin_token():
    # Exempt the login endpoint — it issues tokens, doesn't need one
    if request.path == "/api/admin/login":
        return

    if not request.path.startswith("/api/admin/") and request.path != "/api/admin":
        return  # public route — pass through

    # Accept the session token from either the header or the HttpOnly cookie
    token = (
        request.headers.get("X-Admin-Token", "").strip()
        or request.cookies.get("admin_session", "").strip()
    )

    if not token or not validate_session(token):
        return jsonify({"error": "Unauthorized"}), 401
