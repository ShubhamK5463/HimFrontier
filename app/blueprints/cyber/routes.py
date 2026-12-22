"""
app/blueprints/cyber/routes.py

Public API routes for Cyber news.

CHANGE (v2): No routing logic changes.  The service layer (services/cyber.py)
now reads from `cyber_news` instead of `indian_defence`, but all URLs,
response shapes, and behaviour are identical to v1.

Routes:
  GET /api/cyber              → { hero, list }
  GET /api/cyber/trending     → is_trending_now=TRUE cyber articles
  GET /api/cyber/article/<id> → full article detail
"""

from flask import jsonify, request

import app.services.cyber as svc
from . import cyber_bp
from app.session_store import validate_session


def _require_preview_auth() -> bool:
    """Return True only when the caller supplies a valid session token.

    Accepted sources:
      1. Authorization: Bearer <session_token> header
      2. X-Admin-Token header
      3. admin_session HttpOnly cookie

    The token is validated against the server-side session store — ADMIN_SECRET_TOKEN
    is never compared here.
    """
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[len("Bearer "):].strip()
    else:
        token = (
            request.headers.get("X-Admin-Token", "")
            or request.cookies.get("admin_session", "")
        ).strip()
    return validate_session(token)


@cyber_bp.route("/api/cyber", methods=["GET"])
def cyber_news():
    try:
        page = max(1, int(request.args.get("page", 1)))
    except (ValueError, TypeError):
        page = 1
    try:
        per_page = min(max(1, int(request.args.get("per_page", 8))), 50)
    except (ValueError, TypeError):
        per_page = 8
    return jsonify(svc.get_feed(page=page, per_page=per_page))


@cyber_bp.route("/api/cyber/trending", methods=["GET"])
def cyber_trending():
    try:
        limit = min(int(request.args.get("limit", "")), 10)
    except (ValueError, TypeError):
        limit = 5

    resp = jsonify(svc.get_trending(limit))
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    resp.headers["Pragma"]        = "no-cache"
    return resp


@cyber_bp.route("/api/cyber/article/<int:article_id>", methods=["GET"])
def get_cyber_article(article_id):
    preview = request.args.get("preview", "").strip() == "1"

    if preview and not _require_preview_auth():
        return jsonify({"error": "Authentication required for preview access"}), 401

    article = svc.get_article_by_id(article_id, published_only=not preview)
    if not article:
        return jsonify({"error": "Cyber article not found"}), 404
    return jsonify(svc.serialise_full(article))
