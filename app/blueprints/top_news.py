"""
Blueprint: Top News API.

Routes:
  GET /api/top-news  → { hero, grid }
"""

from flask import Blueprint, jsonify

import app.services.top_news as svc

top_news_bp = Blueprint("top_news", __name__)


@top_news_bp.route("/api/top-news", methods=["GET"])
def top_news():
    resp = jsonify(svc.get_top_news())
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    resp.headers["Pragma"] = "no-cache"
    return resp
