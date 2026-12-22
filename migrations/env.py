"""
migrations/env.py — Alembic environment for Flask-Migrate.

Flask-Migrate generates this file when you run `flask db init`.
This version is customised for the HimFrontier app-factory pattern so that
Alembic always inherits the correct database URL from the app config rather
than from a hard-coded alembic.ini value.

How it works
------------
`run_migrations_online()` calls `create_app()` to get a fully configured
Flask application, then pulls `SQLALCHEMY_DATABASE_URI` from the app config
and uses that to create the Alembic connection.  This means:

  * No need to duplicate the DB URL in alembic.ini.
  * Pool / SSL settings from create_app() are honoured automatically.
  * Works with python-dotenv: load_dotenv() runs inside run.py before the
    factory, so environment variables are already set by the time Alembic
    calls create_app().

Usage (run from project root)
------------------------------
    # First time only — creates the migrations/ directory structure
    flask db init

    # Generate a migration script from model changes
    flask db migrate -m "describe your change here"

    # Apply the migration to the database
    flask db upgrade

    # Roll back the last migration
    flask db downgrade
"""

import logging
from logging.config import fileConfig

from flask import current_app
from alembic import context

# Alembic Config object — gives access to values in alembic.ini
config = context.config

# Interpret the config file for Python logging.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

logger = logging.getLogger("alembic.env")


def get_engine():
    """Return the SQLAlchemy engine bound to the current Flask app."""
    try:
        # Flask-SQLAlchemy >= 3.x
        return current_app.extensions["sqlalchemy"].engine
    except (KeyError, TypeError):
        # Flask-SQLAlchemy < 3.x fallback
        return current_app.extensions["sqlalchemy"].db.engine


def get_engine_url():
    try:
        return get_engine().url.render_as_string(hide_password=False)
    except AttributeError:
        return str(get_engine().url)


# Override alembic.ini's sqlalchemy.url with the value from the Flask app.
config.set_main_option("sqlalchemy.url", get_engine_url())

# target_metadata must point at the SQLAlchemy MetaData that contains all
# mapped models so that `flask db migrate` can detect schema differences.
# Flask-SQLAlchemy 3.x exposes it via db.metadata.
target_db = current_app.extensions["sqlalchemy"]

try:
    # Flask-SQLAlchemy >= 3.x
    target_metadata = target_db.metadatas[None]
except AttributeError:
    target_metadata = target_db.metadata


# ── Helper ────────────────────────────────────────────────────────────────────

def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode.

    Configures the context with just a URL, without an Engine.  Calls to
    context.execute() emit SQL to the script output.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """
    Run migrations in 'online' mode.

    Creates an Engine and associates a connection with the context.
    """

    def process_revision_directives(context, revision, directives):
        """
        Prevent generating empty migration scripts.

        Alembic always creates a script file even when there are no changes.
        This hook detects that case and clears the directive list so no file
        is written, which avoids cluttering the version directory.
        """
        if getattr(config.cmd_opts, "autogenerate", False):
            script = directives[0]
            if script.upgrade_ops.is_empty():
                directives[:] = []
                logger.info("No schema changes detected — skipping empty migration.")

    conf_args = current_app.extensions["migrate"].configure_args
    if conf_args.get("process_revision_directives") is None:
        conf_args["process_revision_directives"] = process_revision_directives

    connectable = get_engine()

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            **conf_args,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
