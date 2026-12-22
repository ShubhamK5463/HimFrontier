"""
app/models/world_news.py

Maps to the `world_news` table.

OPTIMISATION NOTES
------------------
  idx_wn_status_created
    → get_feed() base query   (status='published', ORDER BY created_at)
    → admin_list()

  idx_wn_status_is_trending
    → get_feed() trending sub-query
    → top_news.get_top_news() wn_heroes
"""

from datetime import datetime, timezone
from sqlalchemy import CheckConstraint, Index, text
from app.ext import db


class WorldNews(db.Model):
    __tablename__ = "world_news"

    __table_args__ = (
        CheckConstraint(
            "status IN ('published','draft')",
            name="ck_world_news_status",
        ),
        # ── Optimised composite indexes ───────────────────────────────────────
        # 1. Base list query: status + sort
        Index("idx_wn_status_created",     "status", "created_at"),
        # 2. Trending filter: status + flag + sort
        Index("idx_wn_status_is_trending",     "status", "is_trending",     "created_at"),
        # 3. Trending Now filter
        Index("idx_wn_status_is_trending_now", "status", "is_trending_now", "created_at"),
    )

    id              = db.Column(db.Integer,                  primary_key=True)
    title           = db.Column(db.Text,    nullable=False)
    summary         = db.Column(db.Text,    nullable=False,  default="")
    body            = db.Column(db.Text,    nullable=False,  default="")
    tag             = db.Column(db.Text,    nullable=False,  default="")
    pub_date        = db.Column(db.Text,    nullable=False)            # human-readable string
    image_url       = db.Column(db.Text,    nullable=False,  default="")
    is_trending     = db.Column(db.Boolean, nullable=False,  default=False)
    is_trending_now = db.Column(db.Boolean, nullable=False,  default=False)
    status          = db.Column(db.Text,    nullable=False,  default="published")
    created_at      = db.Column(db.DateTime(timezone=True),
                                nullable=False,
                                server_default=text('NOW()'),
                                default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return (
            f"<WorldNews id={self.id} is_trending={self.is_trending} "
            f"status={self.status!r} title={self.title[:40]!r}>"
        )
