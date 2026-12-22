"""Remove 'world' from ck_indian_defence_category CheckConstraint

Revision ID: fix_category_constraint_v1
Revises: orm_opt_indexes_v1
Create Date: 2026-04-08

Bug
---
The CHECK constraint on indian_defence.category previously allowed 'world'
as a valid value:

    category IN ('army','navy','airforce','cyber','world','drdo')

However, VALID_CATEGORIES in the service and blueprint layers never included
'world', so any row with category='world' was silently excluded from every
query that filtered on category.in_(VALID_CATEGORIES).  Such rows were also
unreachable via any admin API endpoint.

'world' news is served entirely from the separate `world_news` table
(app/models/world_news.py).  No code path in the application creates an
indian_defence row with category='world'.

Fix
---
Drop the old constraint and recreate it without 'world':

    category IN ('army','navy','airforce','cyber','drdo')

SQLite note
-----------
SQLite does not support ALTER TABLE DROP CONSTRAINT, so we use the standard
table-rebuild pattern: rename → recreate → copy → rename back.
PostgreSQL supports DROP CONSTRAINT directly; the upgrade() function detects
the dialect and takes the appropriate path.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.engine.reflection import Inspector


_OLD_CHECK = "category IN ('army','navy','airforce','cyber','world','drdo')"
_NEW_CHECK = "category IN ('army','navy','airforce','cyber','drdo')"
_CONSTRAINT_NAME = "ck_indian_defence_category"


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        _sqlite_upgrade(bind)
    else:
        # PostgreSQL / other ANSI-compliant databases
        op.drop_constraint(_CONSTRAINT_NAME, "indian_defence", type_="check")
        op.create_check_constraint(_CONSTRAINT_NAME, "indian_defence", _NEW_CHECK)


def downgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        _sqlite_downgrade(bind)
    else:
        op.drop_constraint(_CONSTRAINT_NAME, "indian_defence", type_="check")
        op.create_check_constraint(_CONSTRAINT_NAME, "indian_defence", _OLD_CHECK)


# ── SQLite helpers ────────────────────────────────────────────────────────────

def _sqlite_upgrade(bind) -> None:
    """Rebuild indian_defence without 'world' in the category constraint."""
    _sqlite_rebuild(bind, _NEW_CHECK)


def _sqlite_downgrade(bind) -> None:
    """Rebuild indian_defence restoring 'world' in the category constraint."""
    _sqlite_rebuild(bind, _OLD_CHECK)


def _sqlite_rebuild(bind, category_check: str) -> None:
    """
    SQLite table-rebuild pattern for altering a CHECK constraint.
    Steps: rename original → create new with updated constraint → copy data
    → drop renamed original.
    """
    op.execute("PRAGMA foreign_keys = OFF")

    # 1. Rename existing table
    op.execute("ALTER TABLE indian_defence RENAME TO indian_defence_old")

    # 2. Create new table with the updated CHECK constraint
    op.execute(f"""
        CREATE TABLE indian_defence (
            id                    INTEGER     NOT NULL PRIMARY KEY,
            title                 TEXT        NOT NULL,
            summary               TEXT        NOT NULL DEFAULT '',
            body                  TEXT        NOT NULL DEFAULT '',
            category              TEXT        NOT NULL,
            tag                   TEXT        NOT NULL DEFAULT '',
            author                TEXT        NOT NULL DEFAULT '',
            pub_date              TEXT        NOT NULL,
            image_url             TEXT        NOT NULL DEFAULT '',
            is_hero               BOOLEAN     NOT NULL DEFAULT 0,
            is_featured           BOOLEAN     NOT NULL DEFAULT 0,
            is_indiandef_featured BOOLEAN     NOT NULL DEFAULT 0,
            status                TEXT        NOT NULL DEFAULT 'published',
            created_at            DATETIME,
            CONSTRAINT {_CONSTRAINT_NAME}
                CHECK ({category_check}),
            CONSTRAINT ck_indian_defence_status
                CHECK (status IN ('published','draft'))
        )
    """)

    # 3. Copy data (rows with category='world' are dropped in upgrade path
    #    because they would violate the new constraint — but they were already
    #    invisible to the application, so this is safe).
    op.execute("""
        INSERT INTO indian_defence
        SELECT id, title, summary, body, category, tag, author, pub_date,
               image_url, is_hero, is_featured, is_indiandef_featured,
               status, created_at
        FROM   indian_defence_old
        WHERE  category IN ('army','navy','airforce','cyber','drdo')
    """)

    # 4. Drop old table
    op.execute("DROP TABLE indian_defence_old")

    op.execute("PRAGMA foreign_keys = ON")
