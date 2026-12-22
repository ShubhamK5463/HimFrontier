"""
app/models/expert_voice.py

Maps to the `expert_voices` table.

OPTIMISATION NOTES
------------------
  idx_ev_sort_order_id
    → get_all() ORDER BY sort_order, id  (avoids full-table sort)
"""

from datetime import datetime, timezone
from sqlalchemy import Index, text
from app.ext import db


class ExpertVoice(db.Model):
    __tablename__ = "expert_voices"

    __table_args__ = (
        # Covers the default listing ORDER BY sort_order, id
        Index("idx_ev_sort_order_id", "sort_order", "id"),
    )

    id         = db.Column(db.Integer,                  primary_key=True)
    name       = db.Column(db.Text,    nullable=False)
    role       = db.Column(db.Text,    nullable=False)
    quote      = db.Column(db.Text,    nullable=False)
    tag        = db.Column(db.Text,    nullable=False, default="")
    img_url    = db.Column(db.Text,    nullable=False, default="")
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True),
                           nullable=False,
                           server_default=text('NOW()'),
                           default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return f"<ExpertVoice id={self.id} name={self.name!r}>"
