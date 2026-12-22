"""
Admin CRUD routes for World News.

Routes:
  GET    /api/admin/world-news
  POST   /api/admin/world-news
  GET    /api/admin/world-news/<id>
  PUT    /api/admin/world-news/<id>
  DELETE /api/admin/world-news/<id>
"""

import logging
from datetime import date

from flask import jsonify, request
from sqlalchemy.exc import SQLAlchemyError

import app.services.world_news as svc
from . import world_news_bp

logger = logging.getLogger(__name__)


@world_news_bp.route("/api/admin/world-news", methods=["GET"])
def admin_list_world_news():
    try:
        result = svc.admin_list(
            status = request.args.get("status", "").strip(),
            page   = int(request.args.get("page", 1)),
        )
    except SQLAlchemyError as exc:
        logger.error("DB error listing world_news: %s", exc)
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


@world_news_bp.route("/api/admin/world-news", methods=["POST"])
def admin_create_world_news():
    data         = request.get_json(silent=True) or {}
    title        = data.get("title",  "").strip()
    status       = data.get("status", "published").strip()
    pub_date_raw = data.get("pub_date", "").strip()

    if not title:
        return jsonify({"error": "title is required"}), 400
    if status not in ("published", "draft"):
        return jsonify({"error": "status must be 'published' or 'draft'"}), 400
    try:
        date.fromisoformat(pub_date_raw)
    except ValueError:
        return jsonify({"error": "pub_date must be YYYY-MM-DD"}), 400

    try:
        article = svc.admin_create({**data, "title": title, "status": status})
    except SQLAlchemyError as exc:
        logger.error("DB error creating world_news: %s", exc)
        return jsonify({"error": "Database error — article not saved."}), 500
    return jsonify(svc.serialise_full(article)), 201


@world_news_bp.route("/api/admin/world-news/<int:article_id>", methods=["GET"])
def admin_get_world_news(article_id):
    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching world_news id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Article not found"}), 404
    return jsonify(svc.serialise_full(article))


@world_news_bp.route("/api/admin/world-news/<int:article_id>", methods=["PUT"])
def admin_update_world_news(article_id):
    data         = request.get_json(silent=True) or {}
    title        = data.get("title",  "").strip()
    status       = data.get("status", "published").strip()
    pub_date_raw = data.get("pub_date", "").strip()

    if not title:
        return jsonify({"error": "title is required"}), 400
    if status not in ("published", "draft"):
        return jsonify({"error": "status must be 'published' or 'draft'"}), 400
    try:
        date.fromisoformat(pub_date_raw)
    except ValueError:
        return jsonify({"error": "pub_date must be YYYY-MM-DD"}), 400

    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching world_news id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Article not found"}), 404

    try:
        article = svc.admin_update(article, {**data, "title": title, "status": status})
    except SQLAlchemyError as exc:
        logger.error("DB error updating world_news id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — article not updated."}), 500
    return jsonify(svc.serialise_full(article))


@world_news_bp.route("/api/admin/world-news/<int:article_id>", methods=["DELETE"])
def admin_delete_world_news(article_id):
    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching world_news id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Article not found"}), 404
    try:
        svc.admin_delete(article)
    except SQLAlchemyError as exc:
        logger.error("DB error deleting world_news id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — article not deleted."}), 500
    return jsonify({"deleted": article_id})
