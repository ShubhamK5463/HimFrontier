"""Add ORM optimisation indexes

Revision ID: orm_opt_indexes_v1
Revises:
Create Date: 2026-04-08

These indexes are the DB-side companion to the ORM optimisations in V8.
Each index maps to one or more specific query patterns in the service layer.

indian_defence
--------------
idx_id_status_category_created     (status, category, created_at)
    → get_latest(), get_by_category(), admin_list() — most common filter

idx_id_status_is_hero              (status, is_hero, created_at)
    → top_news.get_top_news() id_heroes

idx_id_status_is_featured          (status, is_featured, created_at)
    → top_news.get_top_news() grid

idx_id_status_is_indiandef_featured (status, is_indiandef_featured, created_at)
    → get_latest() hero rows, get_by_category() hero rows

idx_id_category_is_hero            (category, is_hero)
    → _enforce_hero_cap(), _enforce_cyber_hero_cap()

world_news
----------
idx_wn_status_created              (status, created_at)
    → get_feed() latest, admin_list()

idx_wn_status_is_trending          (status, is_trending, created_at)
    → get_feed() trending, top_news.get_top_news() wn_heroes

expert_voices
-------------
idx_ev_sort_order_id               (sort_order, id)
    → get_all() ORDER BY sort_order, id
"""

from alembic import op


def upgrade() -> None:
    # ── indian_defence ────────────────────────────────────────────────────────
    op.create_index(
        "idx_id_status_category_created",
        "indian_defence",
        ["status", "category", "created_at"],
    )
    op.create_index(
        "idx_id_status_is_hero",
        "indian_defence",
        ["status", "is_hero", "created_at"],
    )
    op.create_index(
        "idx_id_status_is_featured",
        "indian_defence",
        ["status", "is_featured", "created_at"],
    )
    op.create_index(
        "idx_id_status_is_indiandef_featured",
        "indian_defence",
        ["status", "is_indiandef_featured", "created_at"],
    )
    op.create_index(
        "idx_id_category_is_hero",
        "indian_defence",
        ["category", "is_hero"],
    )

    # ── world_news ────────────────────────────────────────────────────────────
    op.create_index(
        "idx_wn_status_created",
        "world_news",
        ["status", "created_at"],
    )
    op.create_index(
        "idx_wn_status_is_trending",
        "world_news",
        ["status", "is_trending", "created_at"],
    )

    # ── expert_voices ─────────────────────────────────────────────────────────
    op.create_index(
        "idx_ev_sort_order_id",
        "expert_voices",
        ["sort_order", "id"],
    )


def downgrade() -> None:
    op.drop_index("idx_ev_sort_order_id",                  table_name="expert_voices")
    op.drop_index("idx_wn_status_is_trending",             table_name="world_news")
    op.drop_index("idx_wn_status_created",                 table_name="world_news")
    op.drop_index("idx_id_category_is_hero",               table_name="indian_defence")
    op.drop_index("idx_id_status_is_indiandef_featured",   table_name="indian_defence")
    op.drop_index("idx_id_status_is_featured",             table_name="indian_defence")
    op.drop_index("idx_id_status_is_hero",                 table_name="indian_defence")
    op.drop_index("idx_id_status_category_created",        table_name="indian_defence")
