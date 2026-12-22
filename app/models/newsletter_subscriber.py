"""
app/models/newsletter_subscriber.py

Maps to the `newsletter_subscribers` table.

Schema
------
CREATE TABLE newsletter_subscribers (
    id         SERIAL      PRIMARY KEY,
    email      TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_newsletter_email UNIQUE (email)
);
CREATE INDEX idx_newsletter_email ON newsletter_subscribers (email);
"""

from datetime import datetime, timezone
from app.ext import db


class NewsletterSubscriber(db.Model):
    __tablename__ = "newsletter_subscribers"

    id         = db.Column(db.Integer,                  primary_key=True)
    email      = db.Column(db.Text,    nullable=False,
                           unique=True)                          # CONSTRAINT uq_newsletter_email
    created_at = db.Column(db.DateTime(timezone=True),
                           nullable=False,
                           default=lambda: datetime.now(timezone.utc))

    def __repr__(self):
        return f"<NewsletterSubscriber id={self.id} email={self.email!r}>"
