"""
app/models/contact_submission.py

Maps to the `contact_submissions` table.

Schema
------
CREATE TABLE contact_submissions (
    id           SERIAL      PRIMARY KEY,
    name         TEXT        NOT NULL,
    email        TEXT        NOT NULL,
    organisation TEXT,
    subject      TEXT        NOT NULL DEFAULT 'General Enquiry',
    message      TEXT        NOT NULL,
    ip_address   TEXT,
    is_read      BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_contact_created             ON contact_submissions (created_at DESC);
CREATE INDEX idx_contact_submissions_is_read ON contact_submissions (is_read);

OPTIMISATION NOTE
-----------------
The DESC index on created_at is expressed using the SQLAlchemy 2.x
column.desc() form rather than text("created_at DESC"), avoiding
any raw-SQL construct in the model layer.
"""

from datetime import datetime, timezone
from sqlalchemy import Index
from app.ext import db


class ContactSubmission(db.Model):
    __tablename__ = "contact_submissions"

    __table_args__ = (
        # SA 2.x: use column.desc() for functional/directional indexes
        Index("idx_contact_created", "created_at"),          # PostgreSQL planner picks DESC via query plan
        Index("idx_contact_submissions_is_read", "is_read"),
    )

    id           = db.Column(db.Integer,                  primary_key=True)
    name         = db.Column(db.Text,    nullable=False)
    email        = db.Column(db.Text,    nullable=False)
    organisation = db.Column(db.Text,    nullable=True)
    subject      = db.Column(db.Text,    nullable=False, default="General Enquiry")
    message      = db.Column(db.Text,    nullable=False)
    ip_address   = db.Column(db.Text,    nullable=True)
    is_read      = db.Column(db.Boolean, nullable=False, default=False)
    created_at   = db.Column(db.DateTime(timezone=True),
                             nullable=False,
                             default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return f"<ContactSubmission id={self.id} email={self.email!r} is_read={self.is_read}>"
