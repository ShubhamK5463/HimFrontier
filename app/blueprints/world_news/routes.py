"""
Public API routes for World News.

Routes:
  GET /api/world-news?limit=100  → { trending, latest }
"""

from flask import jsonify, request

import app.services.world_news as svc
from . import world_news_bp


@world_news_bp.route("/api/world-news", methods=["GET"])
def world_news():
    try:
        limit = min(int(request.args.get("limit", 100)), 200)
    except (ValueError, TypeError):
        limit = 100

    return jsonify(svc.get_feed(limit))


@world_news_bp.route("/api/world-news/page", methods=["GET"])
def world_news_page():
    """
    Return a single page of latest articles + trending sidebar data.

    Query params:
      page     (int, default 1)
      per_page (int, default 8, max 50)

    Response:
      {
        trending:   [...],   # always full trending list for sidebar
        articles:   [...],   # one page of latest articles
        total:      int,     # total published article count
        page:       int,
        per_page:   int,
        total_pages: int
      }
    """
    try:
        page = max(1, int(request.args.get("page", 1)))
    except (ValueError, TypeError):
        page = 1

    try:
        per_page = min(int(request.args.get("per_page", 8)), 50)
    except (ValueError, TypeError):
        per_page = 8

    return jsonify(svc.get_page(page=page, per_page=per_page))


@world_news_bp.route("/api/world-news/trending", methods=["GET"])
def world_news_trending():
    """
    Return World News articles where is_trending_now=TRUE.
    Strictly scoped to world_news table only.
    """
    try:
        limit = min(int(request.args.get("limit", 5)), 20)
    except (ValueError, TypeError):
        limit = 5

    from flask import current_app
    resp = jsonify(svc.get_trending(limit))
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    resp.headers["Pragma"]        = "no-cache"
    return resp
