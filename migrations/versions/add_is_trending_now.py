"""add_is_trending_now

Revision ID: a1b2c3d4e5f6
Revises: (set to your latest revision ID)
Create Date: 2026-04-09

Adds is_trending_now boolean column + indexes to indian_defence and world_news.
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic
revision = 'a1b2c3d4e5f6'
down_revision = None   # ← set to your current head revision ID
branch_labels = None
depends_on = None


def upgrade():
    # ── indian_defence ────────────────────────────────────────
    op.add_column(
        'indian_defence',
        sa.Column('is_trending_now', sa.Boolean(), nullable=False, server_default='false')
    )
    op.create_index(
        'idx_id_status_is_trending_now_category',
        'indian_defence',
        ['status', 'is_trending_now', 'category'],
    )

    # ── world_news ────────────────────────────────────────────
    op.add_column(
        'world_news',
        sa.Column('is_trending_now', sa.Boolean(), nullable=False, server_default='false')
    )
    op.create_index(
        'idx_wn_status_is_trending_now',
        'world_news',
        ['status', 'is_trending_now', 'created_at'],
    )


def downgrade():
    op.drop_index('idx_wn_status_is_trending_now',              table_name='world_news')
    op.drop_column('world_news',      'is_trending_now')

    op.drop_index('idx_id_status_is_trending_now_category',     table_name='indian_defence')
    op.drop_column('indian_defence',  'is_trending_now')
