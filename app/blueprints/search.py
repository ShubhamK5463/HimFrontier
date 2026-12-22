"""
Search blueprint.

Routes:
  GET /api/search/suggest?q=<term>   → autocomplete (up to 8 title matches)
  GET /api/v1/search/suggest         → alias, same view function as above
  GET /api/search?q=<term>           → full search results
  GET /search                        → renders the search results page
"""

from flask import Blueprint, jsonify, request, render_template

import app.services.search as svc
from app.limiter import limiter

search_bp = Blueprint("search", __name__)


@search_bp.route("/api/search/suggest", methods=["GET"])
@search_bp.route("/api/v1/search/suggest", methods=["GET"])
@limiter.limit("60 per minute")
def suggest():
    q = request.args.get("q", "").strip()[:100]  # hard-cap query length
    return jsonify(svc.suggest(q))


@search_bp.route("/api/search", methods=["GET"])
@limiter.limit("30 per minute")
def search_api():
    q = request.args.get("q", "").strip()[:100]  # hard-cap query length
    return jsonify(svc.full_search(q))


@search_bp.route("/search", methods=["GET"])
def search_page():
    return render_template("search.html")
