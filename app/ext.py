"""
app/extensions.py — Shared Flask extension instances.

Centralises extension initialisation so that app/__init__.py stays clean
and individual modules can import `db` without circular-import issues.

Usage
-----
In create_app():
    from app.ext import db, migrate
    db.init_app(app)
    migrate.init_app(app, db)

In a model file:
    from app.ext import db

    class Article(db.Model):
        __tablename__ = "articles"
        id = db.Column(db.Integer, primary_key=True)
        ...

Connection pooling
------------------
Flask-SQLAlchemy forwards all SQLALCHEMY_ENGINE_OPTIONS directly to
SQLAlchemy's create_engine().  The pool settings below mirror the values
already used by app/db.py so both the ORM layer (future) and the raw-query
shim (current) behave consistently.

The actual pool_size / max_overflow values are read from the same env vars
(DB_POOL_MIN_CONN / DB_POOL_MAX_CONN) at app-init time inside create_app(),
so there is a single source of truth.
"""

from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

# ── SQLAlchemy ORM instance ───────────────────────────────────────────────────
# Intentionally un-initialised here; call db.init_app(app) inside create_app().
db = SQLAlchemy()

# ── Flask-Migrate instance ────────────────────────────────────────────────────
# Manages Alembic migrations for the project.
# Initialise with migrate.init_app(app, db) inside create_app() after
# db.init_app(app).  Once initialised, the `flask db` CLI commands become
# available:
#   flask db init          — create the migrations/ directory (first time only)
#   flask db migrate -m "" — auto-generate a new migration script
#   flask db upgrade       — apply pending migrations to the database
#   flask db downgrade     — roll back the last applied migration
migrate = Migrate()
