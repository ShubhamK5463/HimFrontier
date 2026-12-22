"""
app/models/cyber_news.py

Maps to the `cyber_news` table — the dedicated store for all cyber articles.

Cyber articles were previously stored in the `indian_defence` table with
category='cyber'.  They now live here permanently, with their own table,
indexes, and constraint that enforces category='cyber' at the DB level.

COLUMN NOTES
------------
is_cyber_featured
    Previously called is_indiandef_featured in the indian_defence table.
    Renamed to reflect the correct domain.  The service layer and API
    serialisers use this new name; old clients sending is_indiandef_featured
    are mapped in the service layer (see services/cyber.py).

OPTIMISATION NOTES
------------------
  idx_cn_status_created
    → get_feed() base query   (status='published', ORDER BY created_at)
    → admin_list()

  idx_cn_status_is_hero
    → get_feed() hero sub-query

  idx_cn_status_is_featured
    → top_news hero/grid queries

  idx_cn_status_is_cyber_featured
    → get_feed() featured pin rows

  idx_cn_status_is_trending_now
    → get_trending()
"""

from datetime import datetime, timezone
from sqlalchemy import CheckConstraint, Index
from app.ext import db


class CyberNews(db.Model):
    __tablename__ = "cyber_news"

    __table_args__ = (
        CheckConstraint(
            "category = 'cyber'",
            name="ck_cyber_news_category",
        ),
        CheckConstraint(
            "status IN ('published','draft')",
            name="ck_cyber_news_status",
        ),
        # ── Composite indexes ─────────────────────────────────────────────────
        Index("idx_cn_status_created",           "status", "created_at"),
        Index("idx_cn_status_is_hero",           "status", "is_hero",           "created_at"),
        Index("idx_cn_status_is_featured",       "status", "is_featured",       "created_at"),
        Index("idx_cn_status_is_cyber_featured", "status", "is_cyber_featured", "created_at"),
        Index("idx_cn_is_hero",                  "is_hero"),
        Index("idx_cn_status_is_trending_now",   "status", "is_trending_now",   "created_at"),
    )

    id                = db.Column(db.Integer,                  primary_key=True)
    title             = db.Column(db.Text,    nullable=False)
    summary           = db.Column(db.Text,    nullable=False,  default="")
    body              = db.Column(db.Text,    nullable=False,  default="")
    category          = db.Column(db.Text,    nullable=False,  default="cyber")
    tag               = db.Column(db.Text,    nullable=False,  default="")
    author            = db.Column(db.Text,    nullable=False,  default="")
    pub_date          = db.Column(db.Text,    nullable=False,  default="")
    image_url         = db.Column(db.Text,    nullable=False,  default="")
    is_hero           = db.Column(db.Boolean, nullable=False,  default=False)
    is_featured       = db.Column(db.Boolean, nullable=False,  default=False)
    is_cyber_featured = db.Column(db.Boolean, nullable=False,  default=False)
    is_trending_now   = db.Column(db.Boolean, nullable=False,  default=False)
    status            = db.Column(db.Text,    nullable=False,  default="published")
    created_at        = db.Column(db.DateTime(timezone=True),
                                  default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return (
            f"<CyberNews id={self.id} status={self.status!r} "
            f"is_hero={self.is_hero} title={self.title[:40]!r}>"
        )
