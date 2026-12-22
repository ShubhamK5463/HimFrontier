<p align="center">
  <img src="title.png" alt="Himfrontier">
</p>

A news platform covering Indian Defence, Cyber Security and World Affairs, built with Flask, SQLAlchemy and PostgreSQL (Neon).

## Features

- Home page with top stories, photo strip, globe facts, expert voices and videos
- Section pages for Indian Defence (Army, Navy, Air Force, DRDO), Cyber and World news
- Article pages and site search with suggestions
- Admin panel for managing content, with image uploads via Cloudinary
- Contact form with email notifications and replies (SMTP)
- Newsletter signup via Mailchimp
- Rate limiting and expiring admin sessions

## Tech stack

| Layer | Used |
|---|---|
| Backend | Python, Flask, Flask-SQLAlchemy, Flask-Migrate, Flask-Limiter, Flask-CORS |
| Database | PostgreSQL (Neon) |
| Frontend | Jinja2 templates, vanilla JavaScript, CSS |
| Services | YouTube Data API v3, Cloudinary, Mailchimp, SMTP |

## Getting started

### Prerequisites

- Python 3.10+
- A PostgreSQL database with SSL enabled (the app requires `sslmode=require`; Neon works out of the box)
- `libmagic` (Debian/Ubuntu: `sudo apt install libmagic1`, macOS: `brew install libmagic`)

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt "sqlalchemy<2.1" psycopg2-binary
```

### 2. Configure

```bash
cp .env.example .env
```

Edit `.env`. The minimum for local development:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
CORS_ALLOWED_ORIGINS=http://localhost:5000
NUM_PROXIES=0
ADMIN_USERNAME=admin
ADMIN_PASSWORD=choose-a-strong-password
ADMIN_SECRET_TOKEN=paste-a-random-token
```

Generate a token with `python -c "import secrets; print(secrets.token_hex(32))"`.

### 3. Create the database tables

```bash
flask --app run:app shell
>>> from app.ext import db
>>> db.create_all()
>>> exit()
```

### 4. Run

```bash
python run.py
```

Open http://localhost:5000. The admin panel is at `/login`. A new database is empty, so add content there.

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins (required to start) |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SECRET_TOKEN` | Admin login (all three required) |
| `ADMIN_SESSION_TTL` | Session lifetime in seconds (default 3600) |
| `NUM_PROXIES` | Reverse proxies in front of the app (0 locally) |
| `DB_POOL_MIN_CONN`, `DB_POOL_MAX_CONN` | Connection pool size (default 1 and 5) |
| `REDIS_URL` | Shared admin sessions across workers (`pip install redis`) |
| `RATELIMIT_STORAGE_URI` | Shared rate-limit storage (default in-memory) |
| `YOUTUBE_API_KEY` | Video section |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads |
| `MAILCHIMP_API_KEY`, `MAILCHIMP_LIST_ID`, `MAILCHIMP_SERVER` | Newsletter |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `CONTACT_EMAIL_TO` | Contact emails |

## Deployment

```bash
pip install gunicorn
gunicorn run:app --bind 0.0.0.0:8000
```

Set the environment variables on your host. With more than one worker, set `REDIS_URL`, otherwise admin sessions are not shared between workers.

## Project structure

```
├── run.py               # Entry point
├── app/
│   ├── __init__.py      # App factory, admin login, image upload
│   ├── blueprints/      # Routes
│   ├── services/        # Business logic and database queries
│   ├── models/          # SQLAlchemy models
│   ├── templates/       # Jinja2 templates
│   └── static/          # CSS, JS, images
├── migrations/          # Alembic scripts
└── migrations_sql/      # Older SQL files, for reference
```

## API

### Public

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/top-news` | Home page stories |
| GET | `/api/indian-defence` | Defence feed |
| GET | `/api/trending` | Trending defence articles |
| GET | `/api/article/<id>` | Single article |
| GET | `/api/cyber`, `/api/cyber/trending`, `/api/cyber/article/<id>` | Cyber news |
| GET | `/api/world-news`, `/api/world-news/page`, `/api/world-news/trending` | World news |
| GET | `/api/search?q=`, `/api/search/suggest?q=` | Search |
| GET | `/api/globe-facts`, `/api/photo-strip`, `/api/expert-voices` | Home page widgets |
| GET | `/api/videos?source=channel&id=<ID>` | YouTube videos |
| POST | `/api/contact`, `/api/subscribe` | Contact and newsletter forms |

### Admin

Log in with `POST /api/admin/login`, which sets an `admin_session` cookie used by the other admin routes.

| Endpoint | Purpose |
|---|---|
| `/api/admin/logout` | End session |
| `/api/admin/indian-defence`, `/api/admin/cyber`, `/api/admin/world-news` | Manage articles |
| `/api/admin/globe-facts`, `/api/admin/photo-strip`, `/api/admin/expert-voices` | Manage widgets |
| `/api/admin/contact` | Read, delete and reply to submissions |
| `/api/admin/upload-image` | Upload to Cloudinary |

## Known issues

- `flask db upgrade` does not work with the current migration scripts. Use `db.create_all()` as above.
- `requirements.txt` does not list a PostgreSQL driver, which is why step 1 installs one separately.
