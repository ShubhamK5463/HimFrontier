"""
app/services/search.py

Search and autocomplete across indian_defence, cyber_news, and world_news.

CHANGE (v2): Added cyber_news as a third search source.
Previously, cyber articles in indian_defence were included in the
`indian_defence` search query.  After migration they live in cyber_news —
without this update the search would silently miss all cyber content.

CHANGE (v3): full_search() now uses a single UNION ALL query with one
ORDER BY + LIMIT instead of three separate round-trips merged in Python.
The database sorts across all three sources in one pass and returns at most
150 rows, eliminating up to two extra network round-trips per search call.

suggest()     → up to 9 results: 4 defence + 2 cyber + 3 world
full_search() → up to 150 results sorted by created_at desc across all three
                sources in a single UNION ALL query.
"""

from sqlalchemy import or_, literal, union_all
from app.ext import db
from app.models.indian_defence import IndianDefence
from app.models.cyber_news import CyberNews
from app.models.world_news import WorldNews


# ── Column projections used by suggest() ─────────────────────────────────────

_ID_SUGGEST_COLS = (
    IndianDefence.id,
    IndianDefence.title,
    IndianDefence.category,
)

_CN_SUGGEST_COLS = (
    CyberNews.id,
    CyberNews.title,
    CyberNews.category,
)

_WN_SUGGEST_COLS = (
    WorldNews.id,
    WorldNews.title,
)


def suggest(q: str) -> list[dict]:
    """
    Autocomplete: up to 9 title matches (4 defence + 2 cyber + 3 world).
    Returns [] if q is shorter than 2 characters.
    """
    if len(q) < 2:
        return []

    pattern = f"%{q}%"
    results = []

    # Defence (army/navy/airforce/drdo)
    id_rows = (
        db.session.query(*_ID_SUGGEST_COLS)
        .filter(
            IndianDefence.status == "published",
            IndianDefence.title.ilike(pattern),
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(4)
        .all()
    )
    for row in id_rows:
        results.append({
            "title":    row.title,
            "slug":     row.id,
            "source":   "indian_defence",
            "category": row.category,
        })

    # Cyber
    cn_rows = (
        db.session.query(*_CN_SUGGEST_COLS)
        .filter(
            CyberNews.status == "published",
            CyberNews.title.ilike(pattern),
        )
        .order_by(CyberNews.created_at.desc())
        .limit(2)
        .all()
    )
    for row in cn_rows:
        results.append({
            "title":    row.title,
            "slug":     row.id,
            "source":   "cyber_news",
            "category": "cyber",
        })

    # World news
    wn_rows = (
        db.session.query(*_WN_SUGGEST_COLS)
        .filter(
            WorldNews.status == "published",
            WorldNews.title.ilike(pattern),
        )
        .order_by(WorldNews.created_at.desc())
        .limit(3)
        .all()
    )
    for row in wn_rows:
        results.append({
            "title":    row.title,
            "slug":     row.id,
            "source":   "world_news",
            "category": "world",
        })

    return results[:9]


def full_search(q: str) -> dict:
    """
    Full-text search across indian_defence, cyber_news, and world_news using
    ILIKE on title + summary.  Results are merged and sorted newest-first.
    Returns { query, total, results }.

    Implementation note: a single UNION ALL query with one ORDER BY + LIMIT
    replaces three separate round-trips + Python-level sort.  The database
    sorts across all three sources in one pass and returns at most 150 rows.
    WorldNews has no `category` column, so a constant string is projected in
    its place to keep the column list uniform across all three legs.
    """
    if not q:
        return {"query": "", "total": 0, "results": []}

    pattern = f"%{q}%"

    # ── Per-source sub-queries (no ORDER BY / LIMIT here; applied on UNION) ──

    id_q = (
        db.session.query(
            IndianDefence.id,
            IndianDefence.title,
            IndianDefence.summary,
            IndianDefence.category,
            IndianDefence.tag,
            IndianDefence.pub_date,
            IndianDefence.image_url,
            IndianDefence.created_at,
            literal("indian_defence").label("source"),
        )
        .filter(
            IndianDefence.status == "published",
            or_(
                IndianDefence.title.ilike(pattern),
                IndianDefence.summary.ilike(pattern),
            ),
        )
    )

    cn_q = (
        db.session.query(
            CyberNews.id,
            CyberNews.title,
            CyberNews.summary,
            literal("cyber").label("category"),
            CyberNews.tag,
            CyberNews.pub_date,
            CyberNews.image_url,
            CyberNews.created_at,
            literal("cyber_news").label("source"),
        )
        .filter(
            CyberNews.status == "published",
            or_(
                CyberNews.title.ilike(pattern),
                CyberNews.summary.ilike(pattern),
            ),
        )
    )

    wn_q = (
        db.session.query(
            WorldNews.id,
            WorldNews.title,
            WorldNews.summary,
            literal("world_news").label("category"),
            WorldNews.tag,
            WorldNews.pub_date,
            WorldNews.image_url,
            WorldNews.created_at,
            literal("world_news").label("source"),
        )
        .filter(
            WorldNews.status == "published",
            or_(
                WorldNews.title.ilike(pattern),
                WorldNews.summary.ilike(pattern),
            ),
        )
    )

    # ── Single UNION ALL: sorted and capped at the database level ─────────────

    union_stmt = union_all(
        id_q.subquery().select(),
        cn_q.subquery().select(),
        wn_q.subquery().select(),
    )

    # Wrap in a named sub-select so we can ORDER BY + LIMIT on the combined set
    sub = union_stmt.alias("combined")
    rows = (
        db.session.execute(
            sub.select()
            .order_by(sub.c.created_at.desc())
            .limit(150)
        )
        .fetchall()
    )

    results = [
        {
            "id":         row.id,
            "title":      row.title,
            "summary":    row.summary,
            "category":   row.category,
            "tag":        row.tag,
            "pub_date":   row.pub_date,
            "image_url":  row.image_url,
            "created_at": row.created_at.isoformat() if row.created_at else None,
            "source":     row.source,
        }
        for row in rows
    ]

    return {"query": q, "total": len(results), "results": results}
