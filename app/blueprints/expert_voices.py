"""
Blueprint: Expert Voices API (public + admin CRUD).

Routes:
  GET    /api/expert-voices
  GET    /api/admin/expert-voices
  POST   /api/admin/expert-voices
  PUT    /api/admin/expert-voices/<id>
  DELETE /api/admin/expert-voices/<id>
"""

import logging

from flask import Blueprint, jsonify, request
from sqlalchemy.exc import SQLAlchemyError

import app.services.expert_voices as svc

expert_voices_bp = Blueprint("expert_voices", __name__)

logger = logging.getLogger(__name__)


def _validated(data: dict) -> tuple[dict | None, str | None]:
    name  = data.get("name",  "").strip()
    role  = data.get("role",  "").strip()
    quote = data.get("quote", "").strip()

    if not name or not role or not quote:
        return None, "name, role and quote are required"

    try:
        sort_order = int(data.get("sort_order", 0))
    except (ValueError, TypeError):
        return None, "sort_order must be an integer"

    return {
        "name":       name,
        "role":       role,
        "quote":      quote,
        "tag":        data.get("tag",     "").strip(),
        "img_url":    data.get("img_url", "").strip(),
        "sort_order": sort_order,
    }, None


@expert_voices_bp.route("/api/expert-voices", methods=["GET"])
def get_expert_voices():
    return jsonify([svc.serialise(r) for r in svc.get_all()])


@expert_voices_bp.route("/api/admin/expert-voices", methods=["GET"])
def admin_list_expert_voices():
    try:
        rows = svc.get_all()
    except SQLAlchemyError as exc:
        logger.error("DB error listing expert_voices: %s", exc)
        return jsonify({"error": "Database error — could not retrieve voices."}), 500
    return jsonify([svc.serialise_admin(r) for r in rows])


@expert_voices_bp.route("/api/admin/expert-voices", methods=["POST"])
def admin_create_expert_voice():
    clean, err = _validated(request.get_json() or {})
    if err:
        return jsonify({"error": err}), 400
    try:
        voice = svc.create(clean)
    except SQLAlchemyError as exc:
        logger.error("DB error creating expert_voices: %s", exc)
        return jsonify({"error": "Database error — voice not saved."}), 500
    return jsonify(svc.serialise_admin(voice)), 201


@expert_voices_bp.route("/api/admin/expert-voices/<int:voice_id>", methods=["PUT"])
def admin_update_expert_voice(voice_id):
    clean, err = _validated(request.get_json() or {})
    if err:
        return jsonify({"error": err}), 400
    try:
        voice = svc.get_by_id(voice_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching expert_voices id=%s: %s", voice_id, exc)
        return jsonify({"error": "Database error — could not retrieve voice."}), 500
    if not voice:
        return jsonify({"error": "Voice not found"}), 404
    try:
        voice = svc.update(voice, clean)
    except SQLAlchemyError as exc:
        logger.error("DB error updating expert_voices id=%s: %s", voice_id, exc)
        return jsonify({"error": "Database error — voice not updated."}), 500
    return jsonify(svc.serialise_admin(voice))


@expert_voices_bp.route("/api/admin/expert-voices/<int:voice_id>", methods=["DELETE"])
def admin_delete_expert_voice(voice_id):
    try:
        voice = svc.get_by_id(voice_id)
    except SQLAlchemyError as exc:
        logger.error("DB error fetching expert_voices id=%s: %s", voice_id, exc)
        return jsonify({"error": "Database error — could not retrieve voice."}), 500
    if not voice:
        return jsonify({"error": "Voice not found"}), 404
    try:
        svc.delete(voice)
    except SQLAlchemyError as exc:
        logger.error("DB error deleting expert_voices id=%s: %s", voice_id, exc)
        return jsonify({"error": "Database error — voice not deleted."}), 500
    return jsonify({"deleted": voice_id})
