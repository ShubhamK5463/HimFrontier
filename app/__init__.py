"""
HimFrontier — Flask application factory

Blueprint layout
────────────────
  pages            → static page routes
  top_news         → /api/top-news               (reads indian_defence table)
  photo_strip      → /api/photo-strip
  globe_facts      → /api/globe-facts + admin
  expert_voices    → /api/expert-voices + admin
  videos           → /api/videos + admin

  indian_defence/  → /api/indian-defence          (army | navy | airforce | drdo tabs)
    routes.py        /api/trending
    admin.py         /api/article/<id>
                     /api/admin/indian-defence

  world_news/      → /api/world-news
    routes.py        /api/admin/world-news
    admin.py

  cyber/           → /api/cyber
    routes.py        /api/cyber/trending
    admin.py         /api/cyber/article/<id>
                     /api/admin/cyber

Rule: each blueprint uses db.session from app.ext — never raw SQL or psycopg2.
"""

# ── Standard library ──────────────────────────────────────────────────────────
import hashlib
import hmac
import logging
import os
import time

# ── Third-party ───────────────────────────────────────────────────────────────
import magic
import requests as _requests
from flask import Flask, jsonify, make_response, request
from flask_cors import CORS
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.utils import secure_filename

# ── Application ───────────────────────────────────────────────────────────────
from app.admin_auth import require_admin_token
from app.limiter import limiter

logger = logging.getLogger(__name__)

# MIME types accepted for image uploads — validated against actual file content,
# not the filename extension or the attacker-supplied Content-Type header.
_ALLOWED_MIME_TYPES = {"image/png", "image/jpeg", "image/gif", "image/webp"}


def _get_validated_mime(file_stream) -> "str | None":
    """Read the first 2 KB of *file_stream* and return its MIME type if it is
    an allowed image format, or ``None`` if the content is not permitted.

    The stream position is reset to 0 before returning so callers can still
    read the full file afterwards.
    """
    header = file_stream.read(2048)
    file_stream.seek(0)
    detected = magic.from_buffer(header, mime=True)
    return detected if detected in _ALLOWED_MIME_TYPES else None


def create_app():
    app = Flask(__name__, template_folder="templates", static_folder="static")

    # ── PostgreSQL / SQLAlchemy config ────────────────────────────────────────
    _db_url = os.environ.get(
        "SQLALCHEMY_DATABASE_URI",
        os.environ.get("DATABASE_URL", ""),
    )
    if _db_url.startswith("postgres://"):
        _db_url = _db_url.replace("postgres://", "postgresql://", 1)

    app.config["SQLALCHEMY_DATABASE_URI"] = _db_url
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB hard cap — Flask returns 413 if exceeded

    _min_conn = int(os.environ.get("DB_POOL_MIN_CONN", "1"))
    _max_conn = int(os.environ.get("DB_POOL_MAX_CONN", "5"))

    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
        "pool_size":    _min_conn,
        "max_overflow": max(0, _max_conn - _min_conn),
        "pool_pre_ping": True,
        "pool_recycle":  300,
        "connect_args":  {"sslmode": "require"},
    }

    # ── Initialise extensions ─────────────────────────────────────────────────
    from app.ext import db, migrate
    db.init_app(app)

    from app import models as _models  # noqa: F401 — registers all ORM models with Alembic
    migrate.init_app(app, db)

    # ── Session lifecycle ─────────────────────────────────────────────────────
    @app.teardown_appcontext
    def shutdown_session(exception=None):
        if exception:
            db.session.rollback()
        db.session.remove()

    # ── Error handlers (JSON responses for all clients) ──────────────────────
    @app.errorhandler(SQLAlchemyError)
    def handle_db_error(exc):
        db.session.rollback()
        logger.exception("Unhandled database error: %s", exc)
        return jsonify({"error": "A database error occurred. Please try again."}), 500

    @app.errorhandler(401)
    def unauthorized(e):
        return jsonify({"error": "Unauthorized"}), 401

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({"error": "Method not allowed"}), 405

    @app.errorhandler(413)
    def request_too_large(e):
        return jsonify({"error": "File too large (max 10 MB)"}), 413

    @app.errorhandler(429)
    def ratelimit_handler(e):
        return jsonify({"error": "Too many requests. Please slow down."}), 429

    # ── Rate limiting ─────────────────────────────────────────────────────────
    limiter.init_app(app)

    # ── Admin authentication ──────────────────────────────────────────────────
    app.before_request(require_admin_token)

    # ── Admin login endpoint ──────────────────────────────────────────────────
    @app.route("/api/admin/login", methods=["POST"])
    @limiter.limit("5 per minute; 20 per hour")
    def admin_login():
        from app.session_store import SESSION_TTL, create_session

        data     = request.get_json(silent=True) or {}
        username = data.get("username", "").strip()
        password = data.get("password", "")

        expected_user  = os.environ.get("ADMIN_USERNAME", "").strip()
        expected_pass  = os.environ.get("ADMIN_PASSWORD", "").strip()
        # ADMIN_SECRET_TOKEN is validated here only — it is NEVER sent to the client
        expected_token = os.environ.get("ADMIN_SECRET_TOKEN", "").strip()

        def _eq(a: str, b: str) -> bool:
            return hmac.compare_digest(a.encode(), b.encode()) if (a and b) else False

        if not (expected_user and expected_pass and expected_token):
            return jsonify({"error": "Admin credentials not configured on the server."}), 500

        if _eq(username, expected_user) and _eq(password, expected_pass):
            # Issue a short-lived session token — ADMIN_SECRET_TOKEN stays server-side
            session_token = create_session()
            _is_secure    = request.is_secure or request.headers.get("X-Forwarded-Proto") == "https"
            resp = make_response(jsonify({"ok": True}), 200)
            resp.set_cookie(
                "admin_session", session_token,
                httponly=True,
                secure=_is_secure,
                samesite="Strict",
                max_age=SESSION_TTL,
            )
            return resp

        return jsonify({"error": "Invalid username or password."}), 401

    # ── Admin logout endpoint ─────────────────────────────────────────────────
    @app.route("/api/admin/logout", methods=["POST"])
    def admin_logout():
        from app.session_store import revoke_session

        token = (
            request.headers.get("X-Admin-Token", "").strip()
            or request.cookies.get("admin_session", "").strip()
        )
        revoke_session(token)
        resp = make_response(jsonify({"ok": True}), 200)
        resp.delete_cookie("admin_session")
        return resp

    # ── CORS ──────────────────────────────────────────────────────────────────
    _raw_origins     = os.environ.get("CORS_ALLOWED_ORIGINS", "")
    _allowed_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]
    if not _allowed_origins:
        raise RuntimeError(
            "CORS_ALLOWED_ORIGINS is not set. "
            "Set it to your frontend origin(s) before starting the server "
            "(e.g. CORS_ALLOWED_ORIGINS=https://example.com)."
        )
    CORS(app, origins=_allowed_origins)

    # ── Proxy trust ───────────────────────────────────────────────────────────
    _num_proxies = int(os.environ.get("NUM_PROXIES", "0"))
    if _num_proxies > 0:
        app.wsgi_app = ProxyFix(
            app.wsgi_app,
            x_for=_num_proxies,
            x_proto=_num_proxies,
            x_host=_num_proxies,
        )
    else:
        logger.warning(
            "NUM_PROXIES=0: if running behind a reverse proxy (Render, Railway, "
            "Heroku, nginx), set NUM_PROXIES=1 or rate limiting and IP logging "
            "will key on the load balancer address, not the client IP."
        )

    # ── Image upload endpoint (Cloudinary) ────────────────────────────────────
    @app.route("/api/admin/upload-image", methods=["POST"])
    def upload_image():
        cloud_name = os.environ.get("CLOUDINARY_CLOUD_NAME", "").strip()
        api_key    = os.environ.get("CLOUDINARY_API_KEY", "").strip()
        api_secret = os.environ.get("CLOUDINARY_API_SECRET", "").strip()

        if not all([cloud_name, api_key, api_secret]):
            return jsonify({"error": (
                "Cloudinary credentials not configured. "
                "Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, "
                "and CLOUDINARY_API_SECRET in your environment."
            )}), 500

        if "image" not in request.files:
            return jsonify({"error": "No image field in request"}), 400
        file = request.files["image"]
        if file.filename == "":
            return jsonify({"error": "No file selected"}), 400

        # Validate against actual magic bytes — extension and Content-Type are
        # both attacker-controlled and must not be trusted for security decisions.
        validated_mime = _get_validated_mime(file.stream)
        if validated_mime is None:
            return jsonify({"error": "File type not allowed"}), 400

        # Sanitise the filename to prevent path-traversal or shell-injection
        # payloads embedded in filenames (e.g. "../../evil.php").
        safe_name = secure_filename(file.filename) or "upload"

        timestamp  = str(int(time.time()))
        folder     = "himfrontier"
        sig_string = f"folder={folder}&timestamp={timestamp}{api_secret}"
        signature  = hashlib.sha1(sig_string.encode()).hexdigest()

        upload_url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload"
        try:
            resp     = _requests.post(upload_url, data={
                "api_key":   api_key,
                "timestamp": timestamp,
                "signature": signature,
                "folder":    folder,
            }, files={"file": (safe_name, file.stream, validated_mime)}, timeout=30)
            cld_data = resp.json()
            if not resp.ok:
                cld_error = cld_data.get("error", {}).get("message", resp.text)
                return jsonify({"error": f"Cloudinary error: {cld_error}"}), 502
            return jsonify({"url": cld_data["secure_url"]}), 200
        except Exception as exc:
            return jsonify({"error": f"Cloudinary upload failed: {exc}"}), 500

    # ── Register blueprints ───────────────────────────────────────────────────
    from app.blueprints.search import search_bp
    from app.blueprints.pages import pages_bp
    from app.blueprints.top_news import top_news_bp
    from app.blueprints.photo_strip import photo_strip_bp
    from app.blueprints.globe_facts import globe_facts_bp
    from app.blueprints.expert_voices import expert_voices_bp
    from app.blueprints.videos import videos_bp
    from app.blueprints.indian_defence import indian_defence_bp
    from app.blueprints.world_news import world_news_bp
    from app.blueprints.cyber import cyber_bp
    from app.blueprints.newsletter import newsletter_bp
    from app.blueprints.contact import contact_bp

    for bp in (
        search_bp, pages_bp, top_news_bp, photo_strip_bp, globe_facts_bp,
        expert_voices_bp, videos_bp, indian_defence_bp, world_news_bp,
        cyber_bp, newsletter_bp, contact_bp,
    ):
        app.register_blueprint(bp)

    return app
