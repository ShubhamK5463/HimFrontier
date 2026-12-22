"""
app/blueprints/cyber/admin.py

Admin CRUD routes for Cyber articles.

CHANGE (v2): No routing logic changes.  service layer now reads/writes
`cyber_news` instead of `indian_defence`.

Routes:
  GET    /api/admin/cyber
  POST   /api/admin/cyber
  GET    /api/admin/cyber/<id>
  PUT    /api/admin/cyber/<id>
  DELETE /api/admin/cyber/<id>
"""

import logging

from flask import jsonify, request
from sqlalchemy.exc import SQLAlchemyError

import app.services.cyber as svc
from . import cyber_bp

logger = logging.getLogger(__name__)


@cyber_bp.route("/api/admin/cyber", methods=["GET"])
def admin_list_cyber():
    try:
        result = svc.admin_list(
            status = request.args.get("status", "").strip(),
            q      = request.args.get("q",      "").strip(),
            flag   = request.args.get("flag",   "").strip(),
            page   = int(request.args.get("page", 1)),
        )
    except SQLAlchemyError as exc:
        logger.error("DB error listing cyber: %s", exc)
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


@cyber_bp.route("/api/admin/cyber", methods=["POST"])
def admin_create_cyber():
    data   = request.get_json(silent=True) or {}
    title  = data.get("title", "").strip()
    status = data.get("status", "published").strip()

    if not title:
        return jsonify({"error": "title is required"}), 400
    if status not in ("published", "draft"):
        return jsonify({"error": "status must be published or draft"}), 400

    clean   = {**data, "title": title, "status": status}
    try:
        article = svc.admin_create(clean)
    except SQLAlchemyError as exc:
        logger.error("DB error creating cyber: %s", exc)
        return jsonify({"error": "Database error — article not saved."}), 500
    return jsonify(svc.serialise_admin(article)), 201


@cyber_bp.route("/api/admin/cyber/<int:article_id>", methods=["GET"])
def admin_get_cyber(article_id):
    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching cyber id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Cyber article not found"}), 404
    return jsonify(svc.serialise_admin(article))


@cyber_bp.route("/api/admin/cyber/<int:article_id>", methods=["PUT"])
def admin_update_cyber(article_id):
    data   = request.get_json(silent=True) or {}
    title  = data.get("title", "").strip()
    status = data.get("status", "published").strip()

    if not title:
        return jsonify({"error": "title is required"}), 400
    if status not in ("published", "draft"):
        return jsonify({"error": "status must be published or draft"}), 400

    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching cyber id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Cyber article not found"}), 404

    clean   = {**data, "title": title, "status": status}
    try:
        article = svc.admin_update(article, clean)
    except SQLAlchemyError as exc:
        logger.error("DB error updating cyber id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — article not updated."}), 500
    return jsonify(svc.serialise_admin(article))


@cyber_bp.route("/api/admin/cyber/<int:article_id>", methods=["DELETE"])
def admin_delete_cyber(article_id):
    try:
        article = svc.admin_get(article_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching cyber id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — could not retrieve article."}), 500
    if not article:
        return jsonify({"error": "Cyber article not found"}), 404
    try:
        svc.admin_delete(article)
    except SQLAlchemyError as exc:
        logger.error("DB error deleting cyber id=%s: %s", article_id, exc)
        return jsonify({"error": "Database error — article not deleted."}), 500
    return jsonify({"deleted": article_id})
