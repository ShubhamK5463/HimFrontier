"""
app/services/top_news.py

Aggregates hero + grid data for the home-page Top News section.

FIXES (v3)
----------
BUG 1 — Cyber and World articles never appeared in the grid (2nd row).
  The grid query only read `indian_defence WHERE is_featured=TRUE`.
  Fix: grid now merges results from all three tables:
    - indian_defence WHERE is_featured=TRUE
    - cyber_news     WHERE is_featured=TRUE  (catches demoted cyber heroes too)
    - world_news     WHERE is_trending=TRUE  (world has no is_featured; is_trending
                                              is the closest semantic equivalent)

BUG 2 — Cyber hero demotion produced invisible articles.
  _enforce_cyber_hero_cap() demotes excess heroes to is_featured=True on cyber_news,
  but the old grid query never read cyber_news.is_featured, so demoted cyber articles
  simply vanished.  Fixed by BUG 1 fix above.

BUG 3 — JS grid click handler had no `source` field on grid articles.
  buildGridCard in main.js needs `source` to construct the correct article URL.
  Fix: all row serialisers include `source`; grid dict now preserves it so JS
  can call /article/<id>?source=cyber_news or ?source=world_news as needed.

Grid deduplication: articles already in hero are excluded, keyed by (id, source)
since IDs are per-table and can collide numerically across tables.
"""

from app.ext import db
from app.models.indian_defence import IndianDefence
from app.models.cyber_news import CyberNews
from app.models.world_news import WorldNews


# ── Column projections ────────────────────────────────────────────────────────

_ID_CARD_COLS = (
    IndianDefence.id,
    IndianDefence.title,
    IndianDefence.summary,
    IndianDefence.category,
    IndianDefence.tag,
    IndianDefence.author,
    IndianDefence.pub_date,
    IndianDefence.image_url,
    IndianDefence.created_at,
)

_CN_CARD_COLS = (
    CyberNews.id,
    CyberNews.title,
    CyberNews.summary,
    CyberNews.category,
    CyberNews.tag,
    CyberNews.author,
    CyberNews.pub_date,
    CyberNews.image_url,
    CyberNews.created_at,
)

_WN_CARD_COLS = (
    WorldNews.id,
    WorldNews.title,
    WorldNews.summary,
    WorldNews.pub_date,
    WorldNews.image_url,
    WorldNews.created_at,
)


# ── Row serialisers (all include `source` so JS can route article clicks) ─────

def _id_row(row) -> dict:
    return {
        "id":         row.id,
        "title":      row.title,
        "summary":    row.summary,
        "category":   row.category,
        "tag":        row.tag,
        "author":     row.author,
        "pub_date":   row.pub_date,
        "image_url":  row.image_url,
        "source":     "indian_defence",
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


def _cn_row(row) -> dict:
    return {
        "id":         row.id,
        "title":      row.title,
        "summary":    row.summary,
        "category":   "cyber",
        "tag":        row.tag,
        "author":     row.author,
        "pub_date":   row.pub_date,
        "image_url":  row.image_url,
        "source":     "cyber_news",
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


def _wn_row(row) -> dict:
    return {
        "id":         row.id,
        "title":      row.title,
        "summary":    row.summary,
        "category":   "world",
        "tag":        "",
        "author":     "",
        "pub_date":   row.pub_date,
        "image_url":  row.image_url,
        "source":     "world_news",
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


def get_top_news() -> dict:
    """
    Return { hero, grid }.

    hero → up to 2 articles (newest-first) merged from:
             - indian_defence WHERE is_hero=TRUE      (LIMIT 2)
             - cyber_news     WHERE is_hero=TRUE      (LIMIT 1)
             - world_news     WHERE is_trending=TRUE  (LIMIT 2)

    grid → up to 10 articles (newest-first) merged from:
             - indian_defence WHERE is_featured=TRUE
             - cyber_news     WHERE is_featured=TRUE  (includes demoted heroes)
             - world_news     WHERE is_trending=TRUE  (world's equivalent of featured)
           Articles already in the hero slot are excluded (matched by id+source).
    """

    # ── Hero ──────────────────────────────────────────────────────────────────

    id_heroes = (
        db.session.query(*_ID_CARD_COLS)
        .filter(
            IndianDefence.status == "published",
            IndianDefence.is_hero == True,           # noqa: E712
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(2)
        .all()
    )

    cn_heroes = (
        db.session.query(*_CN_CARD_COLS)
        .filter(
            CyberNews.status == "published",
            CyberNews.is_hero == True,               # noqa: E712
        )
        .order_by(CyberNews.created_at.desc())
        .limit(1)
        .all()
    )

    wn_heroes = (
        db.session.query(*_WN_CARD_COLS)
        .filter(
            WorldNews.status == "published",
            WorldNews.is_trending == True,           # noqa: E712
        )
        .order_by(WorldNews.created_at.desc())
        .limit(2)
        .all()
    )

    combined_hero = (
        [_id_row(r) for r in id_heroes]
        + [_cn_row(r) for r in cn_heroes]
        + [_wn_row(r) for r in wn_heroes]
    )
    combined_hero.sort(key=lambda r: r["created_at"] or "", reverse=True)
    hero = combined_hero[:2]

    # Exclusion set keyed by (id, source) — IDs are per-table and can collide
    hero_keys = {(r["id"], r["source"]) for r in hero}

    # ── Grid ──────────────────────────────────────────────────────────────────

    # 1. Defence featured
    id_featured = (
        db.session.query(*_ID_CARD_COLS)
        .filter(
            IndianDefence.status == "published",
            IndianDefence.is_featured == True,       # noqa: E712
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(20)
        .all()
    )

    # 2. Cyber featured — also catches articles demoted from hero
    cn_featured = (
        db.session.query(*_CN_CARD_COLS)
        .filter(
            CyberNews.status == "published",
            CyberNews.is_featured == True,           # noqa: E712
        )
        .order_by(CyberNews.created_at.desc())
        .limit(20)
        .all()
    )

    # 3. World featured — world_news has no is_featured column.
    #    is_trending is the admin's "pin to top news" flag for world articles.
    #    (is_trending_now is for the sidebar ticker — different purpose)
    wn_featured = (
        db.session.query(*_WN_CARD_COLS)
        .filter(
            WorldNews.status == "published",
            WorldNews.is_trending == True,           # noqa: E712
        )
        .order_by(WorldNews.created_at.desc())
        .limit(20)
        .all()
    )

    combined_grid = (
        [_id_row(r) for r in id_featured]
        + [_cn_row(r) for r in cn_featured]
        + [_wn_row(r) for r in wn_featured]
    )
    combined_grid.sort(key=lambda r: r["created_at"] or "", reverse=True)

    # Exclude hero articles; deduplicate; cap at 10
    seen = set(hero_keys)
    grid = []
    for item in combined_grid:
        key = (item["id"], item["source"])
        if key not in seen:
            seen.add(key)
            # Strip created_at — not needed by the grid renderer
            grid.append({k: v for k, v in item.items() if k != "created_at"})
        if len(grid) >= 10:
            break

    return {"hero": hero, "grid": grid}
