"""
Blueprint: Photo Strip API (public + admin CRUD).

Routes:
  GET    /api/photo-strip
  GET    /api/admin/photo-strip
  POST   /api/admin/photo-strip
  PUT    /api/admin/photo-strip/<id>
  DELETE /api/admin/photo-strip/<id>
"""

from flask import Blueprint, jsonify, request

import app.services.photo_strip as svc

photo_strip_bp = Blueprint("photo_strip", __name__)

_REQUIRED = ("title", "category", "pub_date", "description", "image_url")


def _validated(data: dict) -> tuple[dict | None, str | None]:
    clean = {k: data.get(k, "").strip() for k in _REQUIRED}
    if not all(clean.values()):
        return None, "All fields except sort_order are required"
    try:
        clean["sort_order"] = int(data.get("sort_order", 0))
    except (ValueError, TypeError):
        return None, "sort_order must be an integer"
    return clean, None


@photo_strip_bp.route("/api/photo-strip", methods=["GET"])
def photo_strip():
    return jsonify([svc.serialise(r) for r in svc.get_all()])


@photo_strip_bp.route("/api/admin/photo-strip", methods=["GET"])
def admin_list_photo_strip():
    return jsonify([svc.serialise(r) for r in svc.get_all()])


@photo_strip_bp.route("/api/admin/photo-strip", methods=["POST"])
def admin_create_photo_strip():
    clean, err = _validated(request.get_json() or {})
    if err:
        return jsonify({"error": err}), 400
    return jsonify(svc.serialise(svc.create(clean))), 201


@photo_strip_bp.route("/api/admin/photo-strip/<int:item_id>", methods=["PUT"])
def admin_update_photo_strip(item_id):
    clean, err = _validated(request.get_json() or {})
    if err:
        return jsonify({"error": err}), 400
    item = svc.get_by_id(item_id)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    return jsonify(svc.serialise(svc.update(item, clean)))


@photo_strip_bp.route("/api/admin/photo-strip/<int:item_id>", methods=["DELETE"])
def admin_delete_photo_strip(item_id):
    item = svc.get_by_id(item_id)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    svc.delete(item)
    return jsonify({"deleted": item_id})
