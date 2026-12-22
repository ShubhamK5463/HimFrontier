"""
Indian Defence blueprint package.
Sub-modules:
  routes.py   — public GET routes  (/api/indian-defence, /api/trending, /api/article/<id>)
  admin.py    — admin CRUD         (/api/admin/indian-defence)

Cyber has been moved to its own package: app/blueprints/cyber/
"""

from flask import Blueprint

indian_defence_bp = Blueprint("indian_defence", __name__)

# Categories owned by this package (cyber lives in its own blueprint)
VALID_CATEGORIES = ("army", "navy", "airforce", "drdo")

from . import routes, admin  # noqa: E402  (registers routes onto the blueprint)
