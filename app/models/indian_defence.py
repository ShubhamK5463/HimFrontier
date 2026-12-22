"""
app/models/indian_defence.py

Maps to the `indian_defence` table.

CHANGE (v2): 'cyber' has been removed from the category CHECK constraint.
The table now stores army / navy / airforce / drdo articles only.
Cyber articles live in the dedicated `cyber_news` table.

OPTIMISATION NOTES
------------------
Composite indexes unchanged from v1 — they remain optimal for the
army/navy/airforce/drdo query patterns.  The idx_id_category_is_hero
index no longer needs to filter out cyber (there are none), but keeping
the index as-is has zero cost.
"""

from datetime import datetime, timezone
from sqlalchemy import CheckConstraint, Index, text
from app.ext import db


class IndianDefence(db.Model):
    __tablename__ = "indian_defence"

    __table_args__ = (
        # CHANGED: 'cyber' removed — cyber rows live in cyber_news now.
        CheckConstraint(
            "category IN ('army','navy','airforce','drdo')",
            name="ck_indian_defence_category",
        ),
        CheckConstraint(
            "status IN ('published','draft')",
            name="ck_indian_defence_status",
        ),
        # ── Composite indexes ─────────────────────────────────────────────────
        Index("idx_id_status_category_created",      "status", "category",              "created_at"),
        Index("idx_id_status_is_hero",               "status", "is_hero",               "created_at"),
        Index("idx_id_status_is_featured",           "status", "is_featured",           "created_at"),
        Index("idx_id_status_is_indiandef_featured", "status", "is_indiandef_featured", "created_at"),
        Index("idx_id_category_is_hero",             "category", "is_hero"),
        Index("idx_id_status_is_trending_now_category", "status", "is_trending_now", "category"),
    )

    id                    = db.Column(db.Integer,                  primary_key=True)
    title                 = db.Column(db.Text,    nullable=False)
    summary               = db.Column(db.Text,    nullable=False,  default="")
    body                  = db.Column(db.Text,    nullable=False,  default="")
    category              = db.Column(db.Text,    nullable=False)
    tag                   = db.Column(db.Text,    nullable=False,  default="")
    author                = db.Column(db.Text,    nullable=False,  default="")
    pub_date              = db.Column(db.Text,    nullable=False)
    image_url             = db.Column(db.Text,    nullable=False,  default="")
    is_hero               = db.Column(db.Boolean, nullable=False,  default=False)
    is_featured           = db.Column(db.Boolean, nullable=False,  default=False)
    is_indiandef_featured = db.Column(db.Boolean, nullable=False,  default=False)
    is_trending_now       = db.Column(db.Boolean, nullable=False,  default=False)
    status                = db.Column(db.Text,    nullable=False,  default="published")
    created_at            = db.Column(db.DateTime(timezone=True),
                                      nullable=False,
                                      server_default=text('NOW()'),
                                      default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return (
            f"<IndianDefence id={self.id} category={self.category!r} "
            f"status={self.status!r} title={self.title[:40]!r}>"
        )
