"""
app/models/globe_fact.py

Maps to the `globe_facts` table.

Schema
------
CREATE TABLE globe_facts (
    id         SERIAL PRIMARY KEY,
    region     TEXT NOT NULL CHECK (region IN ('india', 'world')),
    tag        TEXT NOT NULL CHECK (tag    IN ('defence', 'cyber')),
    fact_text  TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
"""

from datetime import datetime, timezone
from sqlalchemy import CheckConstraint
from app.ext import db


class GlobeFact(db.Model):
    __tablename__ = "globe_facts"

    __table_args__ = (
        CheckConstraint("region IN ('india', 'world')", name="ck_globe_facts_region"),
        CheckConstraint("tag    IN ('defence', 'cyber')", name="ck_globe_facts_tag"),
    )

    id         = db.Column(db.Integer,                   primary_key=True)
    region     = db.Column(db.Text,    nullable=False)
    tag        = db.Column(db.Text,    nullable=False)
    fact_text  = db.Column(db.Text,    nullable=False)
    created_at = db.Column(db.DateTime(timezone=True),
                           default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return f"<GlobeFact id={self.id} region={self.region!r} tag={self.tag!r}>"
