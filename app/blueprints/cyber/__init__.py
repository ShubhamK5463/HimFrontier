"""
app/blueprints/cyber/__init__.py

Cyber blueprint package.

CHANGE (v2): Cyber articles now live in the dedicated `cyber_news` table.
The routing is completely unchanged — all public and admin URLs remain the
same.  The service layer (services/cyber.py) transparently reads/writes
cyber_news instead of indian_defence.

Sub-modules:
  routes.py  — public GET  (/api/cyber, /api/cyber/trending, /api/cyber/article/<id>)
  admin.py   — admin CRUD  (/api/admin/cyber)
"""

from flask import Blueprint

cyber_bp = Blueprint("cyber", __name__)

from . import routes, admin  # noqa: E402
