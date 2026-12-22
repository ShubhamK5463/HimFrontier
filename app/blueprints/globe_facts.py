"""
Blueprint: Globe Facts API (public + admin CRUD).

Routes:
  GET    /api/globe-facts?region=india|world|both&limit=5
  GET    /api/admin/globe-facts
  POST   /api/admin/globe-facts
  PUT    /api/admin/globe-facts/<id>
  DELETE /api/admin/globe-facts/<id>
"""

import logging

from flask import Blueprint, jsonify, request
from sqlalchemy.exc import SQLAlchemyError

import app.services.globe_facts as svc

globe_facts_bp = Blueprint("globe_facts", __name__)

logger = logging.getLogger(__name__)


def _validated(data: dict) -> tuple[dict | None, str | None]:
    region    = data.get("region", "").strip()
    tag       = data.get("tag", "").strip()
    fact_text = data.get("fact_text", "").strip()

    if region not in ("india", "world"):
        return None, "region must be 'india' or 'world'"
    if tag not in ("defence", "cyber"):
        return None, "tag must be 'defence' or 'cyber'"
    if not fact_text:
        return None, "fact_text is required"

    return {"region": region, "tag": tag, "fact_text": fact_text}, None


@globe_facts_bp.route("/api/globe-facts", methods=["GET"])
def globe_facts():
    region = request.args.get("region", "both")
    try:
        limit = min(int(request.args.get("limit", "")), 20)
    except (ValueError, TypeError):
        limit = 5
    rows = svc.get_random(region, limit)
    return jsonify([svc.serialise(r) for r in rows])


@globe_facts_bp.route("/api/admin/globe-facts", methods=["GET"])
def admin_list_globe_facts():
    try:
        rows = svc.get_all()
    except SQLAlchemyError as exc:
        logger.error("DB error listing globe_facts: %s", exc)
        return jsonify({"error": "Database error — could not retrieve facts."}), 500
    return jsonify([svc.serialise_admin(r) for r in rows])


@globe_facts_bp.route("/api/admin/globe-facts", methods=["POST"])
def admin_create_globe_fact():
    clean, err = _validated(request.get_json() or {})
    if err:
        return jsonify({"error": err}), 400
    try:
        fact = svc.create(clean)
    except SQLAlchemyError as exc:
        logger.error("DB error creating globe_facts: %s", exc)
        return jsonify({"error": "Database error — fact not saved."}), 500
    return jsonify(svc.serialise_admin(fact)), 201


@globe_facts_bp.route("/api/admin/globe-facts/<int:fact_id>", methods=["PUT"])
def admin_update_globe_fact(fact_id):
    clean, err = _validated(request.get_json() or {})
    if err:
        return jsonify({"error": err}), 400
    try:
        fact = svc.get_by_id(fact_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching globe_facts id=%s: %s", fact_id, exc)
        return jsonify({"error": "Database error — could not retrieve fact."}), 500
    if not fact:
        return jsonify({"error": "Fact not found"}), 404
    try:
        fact = svc.update(fact, clean)
    except SQLAlchemyError as exc:
        logger.error("DB error updating globe_facts id=%s: %s", fact_id, exc)
        return jsonify({"error": "Database error — fact not updated."}), 500
    return jsonify(svc.serialise_admin(fact))


@globe_facts_bp.route("/api/admin/globe-facts/<int:fact_id>", methods=["DELETE"])
def admin_delete_globe_fact(fact_id):
    try:
        fact = svc.get_by_id(fact_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching globe_facts id=%s: %s", fact_id, exc)
        return jsonify({"error": "Database error — could not retrieve fact."}), 500
    if not fact:
        return jsonify({"error": "Fact not found"}), 404
    try:
        svc.delete(fact)
    except SQLAlchemyError as exc:
        logger.error("DB error deleting globe_facts id=%s: %s", fact_id, exc)
        return jsonify({"error": "Database error — fact not deleted."}), 500
    return jsonify({"deleted": fact_id})
