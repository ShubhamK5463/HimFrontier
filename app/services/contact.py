"""
app/services/contact.py

Business logic for contact-form submissions: persistence and admin CRUD.
Email sending (SMTP) stays in the blueprint — it is I/O, not business logic.
"""

from sqlalchemy import or_
from app.db import get_session
from app.ext import db
from app.models.contact_submission import ContactSubmission


# ── Serialiser ────────────────────────────────────────────────────────────────

def serialise(r: ContactSubmission) -> dict:
    return {
        "id":           r.id,
        "name":         r.name,
        "email":        r.email,
        "organisation": r.organisation,
        "subject":      r.subject,
        "message":      r.message,
        "ip_address":   r.ip_address,
        "is_read":      r.is_read,
        "created_at":   r.created_at,
    }


# ── Write ─────────────────────────────────────────────────────────────────────

def save_submission(
    name: str,
    email: str,
    organisation: str,
    subject: str,
    message: str,
    ip: str,
) -> ContactSubmission:
    """Persist a new contact submission and return the saved object."""
    submission = ContactSubmission(
        name         = name,
        email        = email,
        organisation = organisation or None,
        subject      = subject or "General Enquiry",
        message      = message,
        ip_address   = ip or None,
        # created_at omitted — model default handles it
    )
    with get_session():
        db.session.add(submission)
    return submission


# ── Admin reads ───────────────────────────────────────────────────────────────

_ADMIN_PAGE_SIZE = 100


def admin_list(status: str = "", q: str = "", page: int = 1) -> dict:
    """
    Return a paginated slice of contact submissions for the admin panel.
    Capped at _ADMIN_PAGE_SIZE rows per page to prevent full-table loads.
    Returns {'items': [...], 'total': int, 'page': int, 'page_size': int}.
    """
    page  = max(1, page)
    query = ContactSubmission.query

    if status == "read":
        query = query.filter_by(is_read=True)
    elif status == "unread":
        query = query.filter_by(is_read=False)

    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                ContactSubmission.name.ilike(like),
                ContactSubmission.email.ilike(like),
                ContactSubmission.subject.ilike(like),
                ContactSubmission.message.ilike(like),
                ContactSubmission.organisation.ilike(like),
            )
        )

    total = query.count()
    rows  = (
        query.order_by(ContactSubmission.created_at.desc())
        .limit(_ADMIN_PAGE_SIZE)
        .offset((page - 1) * _ADMIN_PAGE_SIZE)
        .all()
    )
    return {"items": rows, "total": total, "page": page, "page_size": _ADMIN_PAGE_SIZE}


def admin_get(sub_id: int) -> ContactSubmission | None:
    return db.session.get(ContactSubmission, sub_id)


def mark_read(submission: ContactSubmission, is_read: bool) -> ContactSubmission:
    submission.is_read = is_read
    with get_session():
        pass
    return submission


def delete_submission(submission: ContactSubmission) -> None:
    with get_session():
        db.session.delete(submission)
