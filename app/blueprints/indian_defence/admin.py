"""
app/blueprints/indian_defence/admin.py

Admin CRUD routes for Indian Defence (army / navy / airforce / drdo).

CHANGE (v2): POST and PUT now return HTTP 400 if `category='cyber'` is sent,
since the service layer raises ValueError for invalid categories.  This gives
a clear error to any admin UI still sending cyber payloads to the wrong endpoint.

Routes:
  GET    /api/admin/indian-defence
  POST   /api/admin/indian-defence
  GET    /api/admin/indian-defence/<id>
  PUT    /api/admin/indian-defence/<id>
  DELETE /api/admin/indian-defence/<id>
"""

import logging
from datetime import date

from flask import jsonify, request
from sqlalchemy.exc import SQLAlchemyError

import app.services.indian_defence as svc
from . import indian_defence_bp, VALID_CATEGORIES

logger = logging.getLogger(__name__)


@indian_defence_bp.route("/api/admin/indian-defence", methods=["GET"])
def admin_list_indian_defence():
    try:
        result = svc.admin_list(
            category = request.args.get("category", "").strip(),
            status   = request.args.get("status",   "").strip(),
            q        = request.args.get("q",        "").strip(),
            flag     = request.args.get("flag",     "").strip(),
            page     = int(request.args.get("page", 1)),
        )
    except SQLAlchemyError as exc:
        logger.error("DB error listing indian_defence: %s", exc)
        return jsonify({"error": "Database error — could not retrieve articles."}), 500
    resp = jsonify({
        "items":     [svc.serialise_admin(r) for r in result["items"]],
        "total":     result["total"],
        "page":      result["page"],
        "page_size": result["page_size"],
    })
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    resp.headers["Pragma"] = "no-cache"
    return resp


@indian_defence_bp.route("/api/admin/indian-defence", methods=["POST"])
def admin_create_indian_defence():
    data         = request.get_json(silent=True) or {}
    title        = data.get("title",    "").strip()
    category     = data.get("category", "").strip()
    status       = data.get("status",   "published").strip()
    pub_date_raw = data.get("pub_date", "").strip()

    if not title:
        return jsonify({"error": "title is required"}), 400
    if category not in VALID_CATEGORIES:
        return jsonify({
            "error": (
                f"Invalid category '{category}'. "
                f"Use one of: {', '.join(VALID_CATEGORIES)}. "
                "Cyber articles must be created via POST /api/admin/cyber."
            )
        }), 400
    if status not in ("published", "draft"):
        return jsonify({"error": "status must be published or draft"}), 400
    try:
        date.fromisoformat(pub_date_raw)
    except ValueError:
        return jsonify({"error": "pub_date must be YYYY-MM-DD"}), 400

    try:
        clean   = {**data, "title": title, "category": category, "status": status}
        article = svc.admin_create(clean)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except SQLAlchemyError as exc:
        logger.error("DB error creating indian_defence: %s", exc)
        return jsonify({"error": "Database error — article not saved."}), 500

    return jsonify(svc.serialise_admin(article)), 201


@indian_defence_bp.route("/api/admin/indian-defence/<int:article_id>", methods=["GET"])
def admin_get_indian_defence(article_id):
    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching indian_defence id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Article not found"}), 404
    return jsonify(svc.serialise_admin(article))


@indian_defence_bp.route("/api/admin/indian-defence/<int:article_id>", methods=["PUT"])
def admin_update_indian_defence(article_id):
    data         = request.get_json(silent=True) or {}
    title        = data.get("title",    "").strip()
    category     = data.get("category", "").strip()
    status       = data.get("status",   "published").strip()
    pub_date_raw = data.get("pub_date", "").strip()

    if not title:
        return jsonify({"error": "title is required"}), 400
    if category not in VALID_CATEGORIES:
        return jsonify({
            "error": (
                f"Invalid category '{category}'. "
                f"Use one of: {', '.join(VALID_CATEGORIES)}."
            )
        }), 400
    if status not in ("published", "draft"):
        return jsonify({"error": "status must be published or draft"}), 400
    try:
        date.fromisoformat(pub_date_raw)
    except ValueError:
        return jsonify({"error": "pub_date must be YYYY-MM-DD"}), 400

    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching indian_defence id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Article not found"}), 404

    try:
        clean   = {**data, "title": title, "category": category, "status": status}
        article = svc.admin_update(article, clean)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except SQLAlchemyError as exc:
        logger.error("DB error updating indian_defence id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — article not updated."}), 500

    return jsonify(svc.serialise_admin(article))


@indian_defence_bp.route("/api/admin/indian-defence/<int:article_id>", methods=["DELETE"])
def admin_delete_indian_defence(article_id):
    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching indian_defence id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Article not found"}), 404
    try:
        svc.admin_delete(article)
    except SQLAlchemyError as exc:
        logger.error("DB error deleting indian_defence id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — article not deleted."}), 500
    return jsonify({"deleted": article_id})
