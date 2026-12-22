"""
app/models/photo_strip.py

Maps to the `photo_strip` table.

Schema
------
CREATE TABLE photo_strip (
    id          SERIAL PRIMARY KEY,
    title       TEXT NOT NULL,
    category    TEXT NOT NULL,
    pub_date    TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url   TEXT NOT NULL,
    sort_order  INT  NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
"""

from datetime import datetime, timezone
from sqlalchemy import text
from app.ext import db


class PhotoStrip(db.Model):
    __tablename__ = "photo_strip"

    id          = db.Column(db.Integer,                  primary_key=True)
    title       = db.Column(db.Text,    nullable=False)
    category    = db.Column(db.Text,    nullable=False)
    pub_date    = db.Column(db.Text,    nullable=False)          # human-readable string
    description = db.Column(db.Text,    nullable=False)
    image_url   = db.Column(db.Text,    nullable=False)
    sort_order  = db.Column(db.Integer, nullable=False, default=0)
    created_at  = db.Column(db.DateTime(timezone=True),
                            nullable=False,
                            server_default=text('NOW()'),
                            default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return f"<PhotoStrip id={self.id} title={self.title!r}>"
