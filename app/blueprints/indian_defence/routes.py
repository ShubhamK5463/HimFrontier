"""
app/blueprints/indian_defence/routes.py

Public API routes for Indian Defence (army / navy / airforce / drdo).
Cyber tab is handled exclusively by app/blueprints/cyber/routes.py.

CHANGE (v2): get_article route now uses the scoped id_svc.get_article_by_id()
which filters to VALID_CATEGORIES only, so it can never accidentally return
a cyber article (those have been migrated to cyber_news anyway).

Routes:
  GET /api/indian-defence?tab=latest|army|navy|airforce|drdo
  GET /api/trending?limit=5
  GET /api/article/<id>?source=world_news
"""

from flask import jsonify, request

import app.services.indian_defence as id_svc
import app.services.world_news as wn_svc
from . import indian_defence_bp, VALID_CATEGORIES
from app.session_store import validate_session

_DEFAULT_PAGE_SIZE = 50
_MAX_PAGE_SIZE     = 200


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


@indian_defence_bp.route("/api/indian-defence", methods=["GET"])
def indian_defence():
    tab = request.args.get("tab", "latest").lower().strip()

    if tab == "cyber":
        return jsonify({"error": "Use /api/cyber endpoint for cyber articles"}), 400
    if tab != "latest" and tab not in VALID_CATEGORIES:
        return jsonify({"error": "Invalid tab. Use: latest, army, navy, airforce, drdo"}), 400

    try:
        page = max(1, int(request.args.get("page", 1)))
    except (ValueError, TypeError):
        page = 1
    try:
        page_size = min(
            max(1, int(request.args.get("page_size", _DEFAULT_PAGE_SIZE))),
            _MAX_PAGE_SIZE,
        )
    except (ValueError, TypeError):
        page_size = _DEFAULT_PAGE_SIZE

    if tab == "latest":
        return jsonify(id_svc.get_latest(page=page, page_size=page_size))

    return jsonify(id_svc.get_by_category(tab, page=page, page_size=page_size))


@indian_defence_bp.route("/api/trending", methods=["GET"])
def trending():
    try:
        limit = min(int(request.args.get("limit", "")), 10)
    except (ValueError, TypeError):
        limit = 5

    resp = jsonify(id_svc.get_trending(limit))
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    resp.headers["Pragma"]        = "no-cache"
    return resp


@indian_defence_bp.route("/api/article/<int:article_id>", methods=["GET"])
def get_article(article_id):
    source  = request.args.get("source",  "").strip().lower()
    preview = request.args.get("preview", "").strip() == "1"

    if preview and not _require_preview_auth():
        return jsonify({"error": "Authentication required for preview access"}), 401

    if source == "world_news":
        article = wn_svc.get_article_by_id(article_id, published_only=not preview)
        if not article:
            return jsonify({"error": "Article not found"}), 404
        return jsonify(wn_svc.serialise_full(article))

    # CHANGE (v2): get_article_by_id now scopes to VALID_CATEGORIES only.
    # Any cyber ID will return None → 404, with a helpful redirect message.
    article = id_svc.get_article_by_id(article_id, published_only=not preview)
    if not article:
        return jsonify({
            "error": "Article not found. "
                     "If this is a cyber article, use /api/cyber/article/<id>."
        }), 404

    return jsonify(id_svc.serialise_full(article))
