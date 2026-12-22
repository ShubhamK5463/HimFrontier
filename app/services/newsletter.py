"""
app/services/newsletter.py

Local subscriber persistence for newsletter sign-ups.
Mailchimp integration stays in the blueprint (external I/O).
"""

from sqlalchemy.exc import IntegrityError
from app.db import get_session
from app.ext import db
from app.models.newsletter_subscriber import NewsletterSubscriber


def is_already_subscribed(email: str) -> bool:
    """Return True if this email address is already in the local table."""
    return NewsletterSubscriber.query.filter_by(email=email).first() is not None


def save_subscriber(email: str) -> bool:
    """
    Persist the email locally.
    Returns True if newly saved, False if the address already existed.
    ON CONFLICT is handled by catching IntegrityError — the UNIQUE constraint
    on the column guarantees at-most-one row per address.
    """
    try:
        with get_session():
            db.session.add(NewsletterSubscriber(email=email))
        return True
    except IntegrityError:
        # Duplicate — race between is_already_subscribed() and this insert.
        # get_session() already rolled back the session on the exception.
        return False
