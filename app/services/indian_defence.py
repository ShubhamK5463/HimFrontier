"""
app/services/indian_defence.py

Business logic for Indian Defence articles (army / navy / airforce / drdo).

CHANGE (v2): Cyber articles no longer live in this table.
  - VALID_CATEGORIES / OWNED_CATEGORIES no longer include 'cyber'.
  - _enforce_hero_cap no longer needs category != 'cyber' filter.
  - get_article_by_id returns 404-like None for any cyber ID (they're gone).
  - The CheckConstraint on the DB now only allows army/navy/airforce/drdo,
    so writing a cyber row is a hard DB error.

OPTIMISATION NOTES
------------------
All three common query patterns hit the composite indexes defined in the
indian_defence model (idx_id_status_category_created, etc.).
"""

from sqlalchemy import or_
from app.db import get_session
from app.ext import db
from app.models.indian_defence import IndianDefence

VALID_CATEGORIES = ("army", "navy", "airforce", "drdo")
OWNED_CATEGORIES = VALID_CATEGORIES

_DEFAULT_PAGE_SIZE = 50
_MAX_PAGE_SIZE     = 200
_CATEGORY_LIST_CAP = 200
_ADMIN_PAGE_SIZE   = 100


# ── Column projection for list cards (avoids loading `body`) ─────────────────

_CARD_COLS = (
    IndianDefence.id,
    IndianDefence.title,
    IndianDefence.summary,
    IndianDefence.category,
    IndianDefence.tag,
    IndianDefence.author,
    IndianDefence.pub_date,
    IndianDefence.image_url,
    IndianDefence.is_hero,
    IndianDefence.is_featured,
    IndianDefence.is_indiandef_featured,
    IndianDefence.is_trending_now,
    IndianDefence.status,
)


# ── Serialisers ───────────────────────────────────────────────────────────────

def serialise(a) -> dict:
    return {
        "id":                    a.id,
        "title":                 a.title,
        "summary":               a.summary,
        "category":              a.category,
        "tag":                   a.tag,
        "author":                a.author,
        "pub_date":              a.pub_date,
        "image_url":             a.image_url,
        "is_hero":               a.is_hero,
        "is_featured":           a.is_featured,
        "is_indiandef_featured": a.is_indiandef_featured,
        "is_trending_now":       a.is_trending_now,
        "status":                a.status,
    }


def serialise_full(a: IndianDefence) -> dict:
    d = serialise(a)
    d["body"] = a.body
    return d


def serialise_admin(a: IndianDefence) -> dict:
    d = serialise(a)
    d["created_at"] = a.created_at
    return d


# ── Public queries ────────────────────────────────────────────────────────────

def get_latest(page: int = 1, page_size: int = _DEFAULT_PAGE_SIZE) -> dict:
    """
    Hero (up to 2 is_indiandef_featured) + paginated list for the 'latest'
    tab.  Scoped strictly to VALID_CATEGORIES — never touches cyber_news.
    """
    page_size = min(max(1, page_size), _MAX_PAGE_SIZE)
    offset    = (page - 1) * page_size

    hero_rows = (
        db.session.query(*_CARD_COLS)
        .filter(
            IndianDefence.status == "published",
            IndianDefence.category.in_(VALID_CATEGORIES),
            IndianDefence.is_indiandef_featured == True,   # noqa: E712
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(2)
        .all()
    )

    total = (
        db.session.query(IndianDefence.id)
        .filter(
            IndianDefence.status == "published",
            IndianDefence.category.in_(VALID_CATEGORIES),
        )
        .count()
    )

    lst = (
        db.session.query(*_CARD_COLS)
        .filter(
            IndianDefence.status == "published",
            IndianDefence.category.in_(VALID_CATEGORIES),
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(page_size)
        .offset(offset)
        .all()
    )

    return {
        "hero":      [serialise(a) for a in hero_rows],
        "list":      [serialise(a) for a in lst],
        "total":     total,
        "page":      page,
        "page_size": page_size,
    }


def get_by_category(tab: str, page: int = 1, page_size: int = _DEFAULT_PAGE_SIZE) -> dict:
    """
    Hero (up to 5 is_indiandef_featured) + paginated list for a specific
    defence category tab (army / navy / airforce / drdo).
    Supports server-side pagination so the frontend can fetch-on-page-change
    just like the 'latest' tab.
    """
    page_size = min(max(1, page_size), _MAX_PAGE_SIZE)
    offset    = (page - 1) * page_size

    hero_rows = (
        db.session.query(*_CARD_COLS)
        .filter(
            IndianDefence.category == tab,
            IndianDefence.status == "published",
            IndianDefence.is_indiandef_featured == True,   # noqa: E712
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(5)
        .all()
    )

    total = (
        db.session.query(IndianDefence.id)
        .filter(
            IndianDefence.category == tab,
            IndianDefence.status == "published",
        )
        .count()
    )

    lst = (
        db.session.query(*_CARD_COLS)
        .filter(
            IndianDefence.category == tab,
            IndianDefence.status == "published",
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(page_size)
        .offset(offset)
        .all()
    )

    return {
        "hero":      [serialise(a) for a in hero_rows],
        "list":      [serialise(a) for a in lst],
        "total":     total,
        "page":      page,
        "page_size": page_size,
    }


def get_trending(limit: int = 5) -> list[dict]:
    """
    Return published Indian Defence articles where is_trending_now=TRUE.
    Scoped to VALID_CATEGORIES — never returns cyber articles.
    Hits idx_id_status_is_trending_now_category.
    """
    limit = min(limit, 20)
    rows = (
        db.session.query(
            IndianDefence.id,
            IndianDefence.title,
            IndianDefence.pub_date,
            IndianDefence.category,
            IndianDefence.image_url,
            IndianDefence.summary,
        )
        .filter(
            IndianDefence.status == "published",
            IndianDefence.is_trending_now == True,   # noqa: E712
            IndianDefence.category.in_(VALID_CATEGORIES),
        )
        .order_by(IndianDefence.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id":        a.id,
            "title":     a.title,
            "pub_date":  a.pub_date,
            "category":  a.category,
            "image_url": a.image_url,
            "summary":   a.summary,
        }
        for a in rows
    ]


def get_article_by_id(article_id: int, *, published_only: bool = True) -> IndianDefence | None:
    """
    Fetch a single Indian Defence article (army/navy/airforce/drdo only).
    Returns None for cyber IDs — those live in cyber_news now.
    """
    q = db.session.query(IndianDefence).filter(
        IndianDefence.id == article_id,
        IndianDefence.category.in_(VALID_CATEGORIES),
    )
    if published_only:
        q = q.filter_by(status="published")
    return q.first()


# ── Admin queries ─────────────────────────────────────────────────────────────

def admin_list(
    category: str = "",
    status: str = "",
    q: str = "",
    flag: str = "",
    page: int = 1,
) -> dict:
    """
    Paginated slice of defence articles for the admin panel.
    Strictly scoped to OWNED_CATEGORIES (no cyber).
    """
    page  = max(1, page)
    query = IndianDefence.query.filter(
        IndianDefence.category.in_(OWNED_CATEGORIES)
    )

    if category and category in VALID_CATEGORIES:
        query = query.filter_by(category=category)
    if status:
        query = query.filter_by(status=status)
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                IndianDefence.title.ilike(like),
                IndianDefence.summary.ilike(like),
                IndianDefence.author.ilike(like),
            )
        )
    if flag == "hero":
        query = query.filter_by(is_hero=True)
    elif flag == "featured":
        query = query.filter_by(is_featured=True)
    elif flag == "indiandef_featured":
        query = query.filter_by(is_indiandef_featured=True)
    elif flag == "trending_now":
        query = query.filter_by(is_trending_now=True)

    total = query.count()
    rows  = (
        query.order_by(IndianDefence.created_at.desc())
        .limit(_ADMIN_PAGE_SIZE)
        .offset((page - 1) * _ADMIN_PAGE_SIZE)
        .all()
    )
    return {"items": rows, "total": total, "page": page, "page_size": _ADMIN_PAGE_SIZE}


def admin_get(article_id: int) -> IndianDefence | None:
    """Fetch a single owned (non-cyber) article for the edit form."""
    return IndianDefence.query.filter(
        IndianDefence.id == article_id,
        IndianDefence.category.in_(OWNED_CATEGORIES),
    ).first()


def _enforce_hero_cap(exclude_id: int | None = None) -> None:
    """
    Enforce the global 2-hero cap across defence categories.
    No longer needs category != 'cyber' filter — cyber is in its own table.
    Uses SELECT FOR UPDATE to prevent race conditions.
    """
    q = (
        db.session.query(IndianDefence)
        .filter(IndianDefence.is_hero == True)       # noqa: E712
        .order_by(IndianDefence.created_at.desc())
        .with_for_update()
    )
    if exclude_id is not None:
        q = q.filter(IndianDefence.id != exclude_id)

    for hero in q.offset(1).all():
        hero.is_hero     = False
        hero.is_featured = True


def admin_create(data: dict) -> IndianDefence:
    is_hero  = bool(data.get("is_hero", False))
    category = data["category"]

    if category not in VALID_CATEGORIES:
        raise ValueError(
            f"Invalid category '{category}'. "
            f"Indian Defence accepts: {', '.join(VALID_CATEGORIES)}. "
            "Cyber articles must be created via /api/admin/cyber."
        )

    if is_hero:
        _enforce_hero_cap()

    article = IndianDefence(
        title                 = data["title"],
        summary               = data.get("summary", ""),
        body                  = data.get("body", ""),
        category              = category,
        tag                   = data.get("tag", ""),
        author                = data.get("author", ""),
        pub_date              = data.get("pub_date", ""),
        image_url             = data.get("image_url", ""),
        is_hero               = is_hero,
        is_featured           = bool(data.get("is_featured", False)),
        is_indiandef_featured = bool(data.get("is_indiandef_featured", False)),
        is_trending_now       = bool(data.get("is_trending_now", False)),
        status                = data.get("status", "published"),
    )
    with get_session():
        db.session.add(article)
    return article


def admin_update(article: IndianDefence, data: dict) -> IndianDefence:
    is_hero  = bool(data.get("is_hero", False))
    category = data["category"]

    if category not in VALID_CATEGORIES:
        raise ValueError(
            f"Invalid category '{category}'. "
            f"Indian Defence accepts: {', '.join(VALID_CATEGORIES)}."
        )

    if is_hero:
        _enforce_hero_cap(exclude_id=article.id)

    article.title                 = data["title"]
    article.summary               = data.get("summary", "")
    article.body                  = data.get("body", "")
    article.category              = category
    article.tag                   = data.get("tag", "")
    article.author                = data.get("author", "")
    article.pub_date              = data.get("pub_date", "")
    article.image_url             = data.get("image_url", "")
    article.is_hero               = is_hero
    article.is_featured           = bool(data.get("is_featured", False))
    article.is_indiandef_featured = bool(data.get("is_indiandef_featured", False))
    article.is_trending_now       = bool(data.get("is_trending_now", False))
    article.status                = data.get("status", "published")
    with get_session():
        pass
    return article


def admin_delete(article: IndianDefence) -> None:
    with get_session():
        db.session.delete(article)
