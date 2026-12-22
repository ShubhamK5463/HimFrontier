"""
app/services/cyber.py

Business logic for Cyber articles.

CHANGE (v2): Cyber articles now live in the dedicated `cyber_news` table
(model: CyberNews) instead of the shared `indian_defence` table.
The public API shape is unchanged — all serialised dicts use the same keys
(is_indiandef_featured is mapped to is_cyber_featured internally so that
existing front-end code receives the correct field name with zero changes).
"""

from sqlalchemy import or_
from app.db import get_session
from app.ext import db
from app.models.cyber_news import CyberNews

# ── Column projection for list cards (avoids loading `body`) ─────────────────

_CARD_COLS = (
    CyberNews.id,
    CyberNews.title,
    CyberNews.summary,
    CyberNews.category,
    CyberNews.tag,
    CyberNews.author,
    CyberNews.pub_date,
    CyberNews.image_url,
    CyberNews.is_hero,
    CyberNews.is_featured,
    CyberNews.is_cyber_featured,
    CyberNews.is_trending_now,
    CyberNews.status,
)


# ── Serialiser ────────────────────────────────────────────────────────────────

def serialise(a) -> dict:
    """
    Public shape for a CyberNews article.
    is_cyber_featured is exposed as is_indiandef_featured to maintain
    backwards-compatibility with existing front-end consumers.
    """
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
        "is_indiandef_featured": a.is_cyber_featured,   # backwards-compat alias
        "is_trending_now":       a.is_trending_now,
        "status":                a.status,
    }


def serialise_full(a: CyberNews) -> dict:
    """Include body — used by the article detail endpoint."""
    d = serialise(a)
    d["body"] = a.body
    return d


def serialise_admin(a: CyberNews) -> dict:
    d = serialise(a)
    d["created_at"] = a.created_at
    return d


# ── Public queries ────────────────────────────────────────────────────────────

def get_article_by_id(article_id: int, *, published_only: bool = True) -> CyberNews | None:
    """Fetch a single cyber article by primary key."""
    q = db.session.query(CyberNews).filter_by(id=article_id)
    if published_only:
        q = q.filter_by(status="published")
    return q.first()


_PUBLIC_PAGE_SIZE = 8


def get_feed(page: int = 1, per_page: int = _PUBLIC_PAGE_SIZE) -> dict:
    """
    Return { hero, list, total, page, per_page, total_pages } for the
    public /api/cyber endpoint.

    hero        → newest is_hero=TRUE cyber article; falls back to newest published.
                  Only returned on page 1.
    list        → published cyber articles for the requested page, newest first.
                  The hero article IS included in the list so it appears in the
                  grid as a normal card as well as the lead banner.
    total       → total count of all published articles (including the hero).
    page        → current page number (1-based).
    per_page    → page size (capped at 50).
    total_pages → total number of pages.

    Hits idx_cn_status_is_hero, idx_cn_status_created.
    """
    page     = max(1, page)
    per_page = min(max(1, per_page), 50)

    # ── Resolve hero (full card data only needed on page 1) ───────────────────
    hero_rows = []
    if page == 1:
        hero_rows = (
            db.session.query(*_CARD_COLS)
            .filter(
                CyberNews.status == "published",
                CyberNews.is_hero == True,               # noqa: E712
            )
            .order_by(CyberNews.created_at.desc())
            .limit(1)
            .all()
        )
        if not hero_rows:
            hero_rows = (
                db.session.query(*_CARD_COLS)
                .filter(CyberNews.status == "published")
                .order_by(CyberNews.created_at.desc())
                .limit(1)
                .all()
            )

    # ── List: all published articles, hero included (no exclusion) ────────────
    list_q = (
        db.session.query(*_CARD_COLS)
        .filter(CyberNews.status == "published")
        .order_by(CyberNews.created_at.desc())
    )

    total = list_q.count()
    total_pages = max(1, -(-total // per_page))  # ceiling division

    lst = list_q.offset((page - 1) * per_page).limit(per_page).all()

    return {
        "hero":        [serialise(a) for a in hero_rows],
        "list":        [serialise(a) for a in lst],
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": total_pages,
    }


def get_trending(limit: int = 5) -> list[dict]:
    """
    Return published Cyber articles where is_trending_now=TRUE.
    Strictly scoped to cyber_news — never touches indian_defence.
    Hits idx_cn_status_is_trending_now.
    """
    limit = min(limit, 20)
    rows = (
        db.session.query(
            CyberNews.id,
            CyberNews.title,
            CyberNews.pub_date,
            CyberNews.category,
            CyberNews.image_url,
            CyberNews.summary,
        )
        .filter(
            CyberNews.status == "published",
            CyberNews.is_trending_now == True,   # noqa: E712
        )
        .order_by(CyberNews.created_at.desc())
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


# ── Admin queries ─────────────────────────────────────────────────────────────

_ADMIN_PAGE_SIZE = 100


def admin_list(status: str = "", q: str = "", flag: str = "", page: int = 1) -> dict:
    """
    Return a paginated slice of cyber articles for the admin panel.
    Capped at _ADMIN_PAGE_SIZE rows per page.
    Returns {'items': [...], 'total': int, 'page': int, 'page_size': int}.
    """
    page  = max(1, page)
    query = CyberNews.query

    if status:
        query = query.filter_by(status=status)
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                CyberNews.title.ilike(like),
                CyberNews.summary.ilike(like),
                CyberNews.author.ilike(like),
            )
        )
    if flag == "hero":
        query = query.filter_by(is_hero=True)
    elif flag == "featured":
        query = query.filter_by(is_featured=True)
    elif flag == "trending_now":
        query = query.filter_by(is_trending_now=True)

    total = query.count()
    rows  = (
        query.order_by(CyberNews.created_at.desc())
        .limit(_ADMIN_PAGE_SIZE)
        .offset((page - 1) * _ADMIN_PAGE_SIZE)
        .all()
    )
    return {"items": rows, "total": total, "page": page, "page_size": _ADMIN_PAGE_SIZE}


def admin_get(article_id: int) -> CyberNews | None:
    return CyberNews.query.filter_by(id=article_id).first()


def _enforce_cyber_hero_cap(exclude_id: int | None = None) -> None:
    """
    Enforce the 1-hero cap for cyber articles.
    Uses SELECT FOR UPDATE to prevent race conditions.
    """
    q = (
        db.session.query(CyberNews)
        .filter(CyberNews.is_hero == True)       # noqa: E712
        .order_by(CyberNews.created_at.desc())
        .with_for_update()
    )
    if exclude_id is not None:
        q = q.filter(CyberNews.id != exclude_id)
    for hero in q.all():
        hero.is_hero     = False
        hero.is_featured = True
    # No commit here — caller commits the entire unit of work atomically.


def admin_create(data: dict) -> CyberNews:
    is_hero = bool(data.get("is_hero", False))
    if is_hero:
        _enforce_cyber_hero_cap()

    # Accept both is_cyber_featured and the legacy is_indiandef_featured key
    is_cyber_featured = bool(
        data.get("is_cyber_featured", data.get("is_indiandef_featured", False))
    )

    article = CyberNews(
        title             = data["title"],
        summary           = data.get("summary", ""),
        body              = data.get("body", ""),
        category          = "cyber",
        tag               = data.get("tag", ""),
        author            = data.get("author", ""),
        pub_date          = data.get("pub_date", ""),
        image_url         = data.get("image_url", ""),
        is_hero           = is_hero,
        is_featured       = bool(data.get("is_featured", False)),
        is_cyber_featured = is_cyber_featured,
        is_trending_now   = bool(data.get("is_trending_now", False)),
        status            = data.get("status", "published"),
    )
    with get_session():
        db.session.add(article)
    return article


def admin_update(article: CyberNews, data: dict) -> CyberNews:
    is_hero = bool(data.get("is_hero", False))
    if is_hero:
        _enforce_cyber_hero_cap(exclude_id=article.id)

    is_cyber_featured = bool(
        data.get("is_cyber_featured", data.get("is_indiandef_featured", False))
    )

    article.title             = data["title"]
    article.summary           = data.get("summary", "")
    article.body              = data.get("body", "")
    article.category          = "cyber"
    article.tag               = data.get("tag", "")
    article.author            = data.get("author", "")
    article.pub_date          = data.get("pub_date", "")
    article.image_url         = data.get("image_url", "")
    article.is_hero           = is_hero
    article.is_featured       = bool(data.get("is_featured", False))
    article.is_cyber_featured = is_cyber_featured
    article.is_trending_now   = bool(data.get("is_trending_now", False))
    article.status            = data.get("status", "published")
    with get_session():
        pass
    return article


def admin_delete(article: CyberNews) -> None:
    with get_session():
        db.session.delete(article)