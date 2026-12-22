"""
app/services/expert_voices.py

Business logic for Expert Voices.
"""

from app.db import get_session
from app.ext import db
from app.models.expert_voice import ExpertVoice


# ── Serialiser ────────────────────────────────────────────────────────────────

def serialise(r: ExpertVoice) -> dict:
    return {
        "id":      r.id,
        "name":    r.name,
        "role":    r.role,
        "quote":   r.quote,
        "tag":     r.tag,
        "img_url": r.img_url,
    }


def serialise_admin(r: ExpertVoice) -> dict:
    d = serialise(r)
    d["sort_order"] = r.sort_order
    d["created_at"] = r.created_at
    return d


# ── Queries ───────────────────────────────────────────────────────────────────

def get_all() -> list[ExpertVoice]:
    return ExpertVoice.query.order_by(ExpertVoice.sort_order, ExpertVoice.id).all()


def get_by_id(voice_id: int) -> ExpertVoice | None:
    return db.session.get(ExpertVoice, voice_id)


def create(data: dict) -> ExpertVoice:
    voice = ExpertVoice(
        name       = data["name"],
        role       = data["role"],
        quote      = data["quote"],
        tag        = data.get("tag", ""),
        img_url    = data.get("img_url", ""),
        sort_order = data.get("sort_order", 0),
    )
    with get_session():
        db.session.add(voice)
    return voice


def update(voice: ExpertVoice, data: dict) -> ExpertVoice:
    voice.name       = data["name"]
    voice.role       = data["role"]
    voice.quote      = data["quote"]
    voice.tag        = data.get("tag", "")
    voice.img_url    = data.get("img_url", "")
    voice.sort_order = data.get("sort_order", 0)
    with get_session():
        pass
    return voice


def delete(voice: ExpertVoice) -> None:
    with get_session():
        db.session.delete(voice)
