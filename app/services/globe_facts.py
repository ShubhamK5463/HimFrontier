"""
app/services/globe_facts.py

Business logic for Globe Facts.
"""

from sqlalchemy import func
from app.db import get_session
from app.ext import db
from app.models.globe_fact import GlobeFact


# ── Serialiser ────────────────────────────────────────────────────────────────

def serialise(r: GlobeFact) -> dict:
    return {"id": r.id, "region": r.region, "tag": r.tag, "fact_text": r.fact_text}


def serialise_admin(r: GlobeFact) -> dict:
    d = serialise(r)
    d["created_at"] = r.created_at
    return d


# ── Queries ───────────────────────────────────────────────────────────────────

def get_random(region: str = "both", limit: int = 5) -> list[GlobeFact]:
    """Return randomised facts, optionally filtered by region."""
    limit = min(limit, 20)
    query = GlobeFact.query
    if region in ("india", "world"):
        query = query.filter_by(region=region)
    return query.order_by(func.random()).limit(limit).all()


def get_all() -> list[GlobeFact]:
    return GlobeFact.query.order_by(GlobeFact.region, GlobeFact.id).all()


def get_by_id(fact_id: int) -> GlobeFact | None:
    return db.session.get(GlobeFact, fact_id)


def create(data: dict) -> GlobeFact:
    fact = GlobeFact(
        region    = data["region"],
        tag       = data["tag"],
        fact_text = data["fact_text"],
    )
    with get_session():
        db.session.add(fact)
    return fact


def update(fact: GlobeFact, data: dict) -> GlobeFact:
    fact.region    = data["region"]
    fact.tag       = data["tag"]
    fact.fact_text = data["fact_text"]
    with get_session():
        pass
    return fact


def delete(fact: GlobeFact) -> None:
    with get_session():
        db.session.delete(fact)
