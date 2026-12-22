"""
app/services/photo_strip.py

Business logic for the Photo Strip section.
"""

from app.db import get_session
from app.ext import db
from app.models.photo_strip import PhotoStrip


# ── Serialiser ────────────────────────────────────────────────────────────────

def serialise(r: PhotoStrip) -> dict:
    return {
        "id":          r.id,
        "title":       r.title,
        "category":    r.category,
        "pub_date":    r.pub_date,
        "description": r.description,
        "image_url":   r.image_url,
        "sort_order":  r.sort_order,
    }


# ── Queries ───────────────────────────────────────────────────────────────────

def get_all() -> list[PhotoStrip]:
    return PhotoStrip.query.order_by(
        PhotoStrip.sort_order.desc(), PhotoStrip.id.desc()
    ).all()


def get_by_id(item_id: int) -> PhotoStrip | None:
    return db.session.get(PhotoStrip, item_id)


def create(data: dict) -> PhotoStrip:
    item = PhotoStrip(
        title       = data["title"],
        category    = data["category"],
        pub_date    = data["pub_date"],
        description = data["description"],
        image_url   = data["image_url"],
        sort_order  = int(data.get("sort_order", 0)),
    )
    with get_session():
        db.session.add(item)
    return item


def update(item: PhotoStrip, data: dict) -> PhotoStrip:
    item.title       = data["title"]
    item.category    = data["category"]
    item.pub_date    = data["pub_date"]
    item.description = data["description"]
    item.image_url   = data["image_url"]
    item.sort_order  = int(data.get("sort_order", 0))
    with get_session():
        pass
    return item


def delete(item: PhotoStrip) -> None:
    with get_session():
        db.session.delete(item)
