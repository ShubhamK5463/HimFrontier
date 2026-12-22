"""
app/services/world_news.py

Business logic for World News articles.
"""

from app.db import get_session
from app.ext import db
from app.models.world_news import WorldNews


# ── Column projection for list cards (avoids loading `body`) ─────────────────

_CARD_COLS = (
    WorldNews.id,
    WorldNews.title,
    WorldNews.summary,
    WorldNews.pub_date,
    WorldNews.image_url,
    WorldNews.tag,
    WorldNews.is_trending,
    WorldNews.is_trending_now,
    WorldNews.status,
)


# ── Serialisers ───────────────────────────────────────────────────────────────

def serialise(a) -> dict:
    return {
        "id":               a.id,
        "title":            a.title,
        "summary":          a.summary,
        "pub_date":         a.pub_date,
        "image_url":        a.image_url,
        "tag":              a.tag,
        "is_trending":      a.is_trending,
        "is_trending_now":  a.is_trending_now,
        "status":           a.status,
    }


def serialise_admin(a) -> dict:
    """Lightweight shape for admin list — omits body to avoid sending megabytes."""
    return {
        "id":               a.id,
        "title":            a.title,
        "summary":          a.summary,
        "pub_date":         a.pub_date,
        "image_url":        a.image_url,
        "tag":              a.tag,
        "is_trending":      a.is_trending,
        "is_trending_now":  a.is_trending_now,
        "status":           a.status,
        "created_at":       a.created_at,
    }


def serialise_full(a: WorldNews) -> dict:
    """Full shape used by article detail + single-article admin endpoints."""
    return {
        "id":                    a.id,
        "title":                 a.title,
        "summary":               a.summary,
        "body":                  a.body,
        "pub_date":              a.pub_date,
        "image_url":             a.image_url,
        "tag":                   a.tag,
        "is_trending":           a.is_trending,
        "is_trending_now":       a.is_trending_now,
        "is_hero":               a.is_trending,   # alias kept for JS compatibility
        "is_featured":           False,
        "is_indiandef_featured": False,
        "status":                a.status,
        "category":              "world",
        "author":                "",
        "created_at":            a.created_at,
    }


# ── Public queries ────────────────────────────────────────────────────────────

def get_feed(limit: int = 100) -> dict:
    """
    Return { trending, latest } for the public world-news endpoint.
    Uses column projection to skip loading `body` for list cards.

    trending → articles where is_trending_now = TRUE
                (shown in the sidebar "Trending Now" list on the World page)
    latest   → all published articles ordered newest-first
                (shown in the article grid; includes is_trending ones for layout)
    """
    limit = min(limit, 200)

    # Trending Now sidebar — uses is_trending_now (admin-toggled flag)
    trending = (
        db.session.query(*_CARD_COLS)
        .filter(
            WorldNews.status == "published",
            WorldNews.is_trending_now == True,       # noqa: E712
        )
        .order_by(WorldNews.created_at.desc())
        .limit(limit)
        .all()
    )

    latest = (
        db.session.query(*_CARD_COLS)
        .filter(WorldNews.status == "published")
        .order_by(WorldNews.created_at.desc())
        .limit(limit)
        .all()
    )

    return {
        "trending": [serialise(a) for a in trending],
        "latest":   [serialise(a) for a in latest],
    }


def get_page(page: int = 1, per_page: int = 8) -> dict:
    """
    Return one page of published articles + the full trending sidebar list
    + a hero field (newest published article) for the lead story card.

    Returns:
      {
        hero:        [...],   # single newest published article (list for JS parity with cyber)
        trending:    [...],
        articles:    [...],   # slice for the requested page only
        total:       int,
        page:        int,
        per_page:    int,
        total_pages: int
      }
    """
    page     = max(1, page)
    per_page = min(max(1, per_page), 50)

    # Hero — newest published article (mirrors cyber page behaviour)
    hero_rows = (
        db.session.query(*_CARD_COLS)
        .filter(WorldNews.status == "published")
        .order_by(WorldNews.created_at.desc())
        .limit(1)
        .all()
    )

    # Trending Now sidebar — unchanged
    trending = (
        db.session.query(*_CARD_COLS)
        .filter(
            WorldNews.status == "published",
            WorldNews.is_trending_now == True,       # noqa: E712
        )
        .order_by(WorldNews.created_at.desc())
        .limit(20)
        .all()
    )

    # Total count for pagination maths
    total = (
        db.session.query(WorldNews.id)
        .filter(WorldNews.status == "published")
        .count()
    )
    total_pages = max(1, -(-total // per_page))  # ceiling division

    # Fetch only the requested page
    articles = (
        db.session.query(*_CARD_COLS)
        .filter(WorldNews.status == "published")
        .order_by(WorldNews.created_at.desc())
        .limit(per_page)
        .offset((page - 1) * per_page)
        .all()
    )

    return {
        "hero":        [serialise(a) for a in hero_rows],
        "trending":    [serialise(a) for a in trending],
        "articles":    [serialise(a) for a in articles],
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": total_pages,
    }


def get_article_by_id(article_id: int, *, published_only: bool = True) -> WorldNews | None:
    q = db.session.query(WorldNews).filter_by(id=article_id)
    if published_only:
        q = q.filter_by(status="published")
    return q.first()


def get_trending(limit: int = 5) -> list[dict]:
    """
    Return published World News articles where is_trending_now=TRUE.
    Strictly scoped to world_news table — never returns defence/cyber articles.
    Hits idx_wn_status_is_trending_now.
    """
    limit = min(limit, 20)
    rows = (
        db.session.query(
            WorldNews.id,
            WorldNews.title,
            WorldNews.pub_date,
            WorldNews.image_url,
            WorldNews.summary,
            WorldNews.tag,
        )
        .filter(
            WorldNews.status == "published",
            WorldNews.is_trending_now == True,   # noqa: E712
        )
        .order_by(WorldNews.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id":        a.id,
            "title":     a.title,
            "pub_date":  a.pub_date,
            "category":  "world",
            "image_url": a.image_url,
            "summary":   a.summary,
            "tag":       a.tag,
        }
        for a in rows
    ]


# ── Admin queries ─────────────────────────────────────────────────────────────

_ADMIN_PAGE_SIZE = 100


_ADMIN_COLS = (
    WorldNews.id,
    WorldNews.title,
    WorldNews.summary,
    WorldNews.pub_date,
    WorldNews.image_url,
    WorldNews.tag,
    WorldNews.is_trending,
    WorldNews.is_trending_now,
    WorldNews.status,
    WorldNews.created_at,
)


def admin_list(status: str = "", page: int = 1) -> dict:
    """
    Return a paginated slice of world-news articles for the admin panel.
    Uses column projection to skip loading `body` — avoids sending megabytes
    of HTML when the list only needs metadata.  Consistent with the indian_defence
    admin list which also omits body via serialise_admin().
    Capped at _ADMIN_PAGE_SIZE rows per page to prevent full-table loads.
    Returns {'items': [...], 'total': int, 'page': int, 'page_size': int}.
    """
    page   = max(1, page)
    filter_ = [WorldNews.status == status] if status in ("published", "draft") else []
    total  = WorldNews.query.filter(*filter_).count()
    rows   = (
        db.session.query(*_ADMIN_COLS)
        .filter(*filter_)
        .order_by(WorldNews.created_at.desc())
        .limit(_ADMIN_PAGE_SIZE)
        .offset((page - 1) * _ADMIN_PAGE_SIZE)
        .all()
    )
    return {"items": rows, "total": total, "page": page, "page_size": _ADMIN_PAGE_SIZE}


def admin_get(article_id: int) -> WorldNews | None:
    return db.session.get(WorldNews, article_id)


def admin_create(data: dict) -> WorldNews:
    article = WorldNews(
        title           = data["title"],
        summary         = data.get("summary", ""),
        body            = data.get("body", ""),
        pub_date        = data.get("pub_date", ""),
        image_url       = data.get("image_url", ""),
        tag             = data.get("tag", ""),
        is_trending     = bool(data.get("is_trending", False)),
        is_trending_now = bool(data.get("is_trending_now", False)),
        status          = data.get("status", "published"),
    )
    with get_session():
        db.session.add(article)
    return article


def admin_update(article: WorldNews, data: dict) -> WorldNews:
    article.title           = data["title"]
    article.summary         = data.get("summary", "")
    article.body            = data.get("body", "")
    article.pub_date        = data.get("pub_date", "")
    article.image_url       = data.get("image_url", "")
    article.tag             = data.get("tag", "")
    article.is_trending     = bool(data.get("is_trending", False))
    article.is_trending_now = bool(data.get("is_trending_now", False))
    article.status          = data.get("status", "published")
    with get_session():
        pass
    return article


def admin_delete(article: WorldNews) -> None:
    with get_session():
        db.session.delete(article)