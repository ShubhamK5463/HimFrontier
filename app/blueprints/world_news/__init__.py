"""
World News blueprint package.
Sub-modules:
  routes.py  — public GET  (/api/world-news)
  admin.py   — admin CRUD  (/api/admin/world-news)
"""

from flask import Blueprint

world_news_bp = Blueprint("world_news", __name__)

from . import routes, admin  # noqa: E402
