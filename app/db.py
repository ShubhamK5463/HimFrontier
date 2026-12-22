"""
app/db.py — Database layer (SQLAlchemy)

Provides get_session(), a context manager used by all service write
operations (create / update / delete).  It automatically commits on
success and rolls back on any exception, giving every mutation a
consistent, safe transaction boundary.

Usage (inside any service)
--------------------------
    from app.db import get_session

    with get_session():
        db.session.add(article)
    # commits here — or rolls back and re-raises if an exception occurred

Environment variables (read by create_app, not here)
-----------------------------------------------------
SQLALCHEMY_DATABASE_URI   PostgreSQL DSN (required)
DB_POOL_MIN_CONN          int  pool_size                    (default: 1)
DB_POOL_MAX_CONN          int  pool_size + max_overflow cap (default: 5)
"""

import logging
from contextlib import contextmanager

from app.ext import db          # Flask-SQLAlchemy instance

logger = logging.getLogger(__name__)


@contextmanager
def get_session():
    """
    Yield the Flask-SQLAlchemy scoped session with automatic commit / rollback.

    Flask-SQLAlchemy binds one scoped session per request automatically, so
    within a route you can also use `db.session` directly.  This context
    manager is provided as a convenience for code that runs outside a request
    context (e.g. CLI commands, background tasks) and for explicit transaction
    boundaries inside a route.

    Usage
    -----
        from app.db import get_session

        with get_session():
            db.session.add(article)
        # commits here — or rolls back if an exception was raised

    Note: the Flask-SQLAlchemy scoped session (db.session) is available
    everywhere inside the request context, so callers do not need the
    yielded session object.  The context manager is used purely for its
    commit / rollback side-effect.

    Raises
    ------
    Re-raises any exception after rolling back, so the caller always sees the
    original error.
    """
    session = db.session
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
