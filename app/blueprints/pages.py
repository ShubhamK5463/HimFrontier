"""
Blueprint: HTML page routes.
"""

from flask import Blueprint, redirect, render_template, request, url_for

from app.session_store import validate_session

pages_bp = Blueprint("pages", __name__)


def _admin_token_valid() -> bool:
    """Return True only when the request carries a valid session token.

    Accepted sources (in priority order):
      1. X-Admin-Token request header  — used by API/JS clients
      2. admin_session HttpOnly cookie  — set by /api/admin/login for browser nav

    The token is validated against the server-side session store (memory or
    Redis).  ADMIN_SECRET_TOKEN is never compared here — it stays server-side
    and is only used at login time.
    """
    token = (
        request.headers.get("X-Admin-Token", "")
        or request.cookies.get("admin_session", "")
    ).strip()
    return validate_session(token)


@pages_bp.route("/")
def index():
    return render_template("index.html")


@pages_bp.route("/login")
def login():
    # Already authenticated — skip straight to admin panel
    if _admin_token_valid():
        return redirect(url_for("pages.admin"))
    return render_template("login.html")


@pages_bp.route("/admin")
@pages_bp.route("/admin/")
def admin():
    if not _admin_token_valid():
        return redirect(url_for("pages.login"))
    return render_template("admin.html")


@pages_bp.route("/article/<int:article_id>")
def article_page(article_id):
    return render_template("article.html")


@pages_bp.route("/indiandef")
@pages_bp.route("/category/indian-defence")
def id_page():
    return render_template("indian_defence.html")


@pages_bp.route("/world")
@pages_bp.route("/category/world")
def world_news():
    return render_template("world_news.html")


@pages_bp.route("/cyber")
@pages_bp.route("/category/cyber")
def cyber_news():
    return render_template("cyber_news.html")


@pages_bp.route("/privacy-policy")
def privacy_policy():
    return render_template("privacy_policy.html")


@pages_bp.route("/terms-of-use")
def terms_of_use():
    return render_template("terms_of_use.html")


@pages_bp.route("/contact")
@pages_bp.route("/contact-us")
def contact_us():
    return render_template("contact_us.html")


@pages_bp.route("/about")
@pages_bp.route("/about-us")
def about_us():
    return render_template("about_us.html")
