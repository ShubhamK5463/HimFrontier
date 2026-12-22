<p align="center">
  <img src="title.png" alt="Himfrontier">
</p>

**HimFrontier** is a dynamic news and information platform designed to bring together the latest updates and insights on Indian Defence, Cybersecurity, and World Affairs.

The platform provides an organized space for exploring **defence developments, cybersecurity trends, international news, and informative content** through an interactive web interface.

---
## Features

- Indian Defence: Explore news and updates related to the Indian Army, Navy, Air Force, and DRDO.
- Cybersecurity: Stay informed about cybersecurity developments, threats, and emerging technologies.
- World News: Access international news and updates on global affairs.
- Trending News: Discover trending and important articles.
- Interactive Globe: Explore geographical information and interesting facts.
- Expert Voices: Read insights and perspectives from experts.
- YouTube Integration: Display relevant video content using the YouTube Data API.
- Smart Search: Search news articles with autocomplete suggestions.
- Newsletter Subscription: Subscribe to receive updates.
- Contact System: Submit queries and receive email responses.
- Admin Dashboard: Manage articles, news categories, submissions, images, and other website content.

---
## Tech Stack

| Category             | Technologies                    |
|----------------------|---------------------------------|
| Backend              | Python, Flask                   |
| Frontend             | HTML5, CSS3, JavaScript         |
| Database             | PostgreSQL (Neon DB)            |
| ORM                  | SQLAlchemy                      |
| Database Migrations  | Flask-Migrate, Alembic          |
| APIs                 | YouTube Data API v3             |
| Image Hosting        | Cloudinary                      |
| Email Services       | SMTP                            |
| Security             | Admin Authentication, Flask-Limiter, CORS |

---
## Project structure

```
├── run.py               # Entry point
├── screenshots/
│   ├── output1.png
│   ├── output2.png
│   └── output3.png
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

---

## Website Preview

<p align="center">
  <img src="screenshots/output1.png" alt="HimFrontier - Explore News by Region" width="100%">
</p>

<p align="center">
  <img src="screenshots/output2.png" alt="HimFrontier - Top News" width="100%">
</p>

<p align="center">
  <img src="screenshots/output3.png" alt="HimFrontier - Cyber News" width="100%">
</p>

---
## Installation & Setup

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

---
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

---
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

---
## Conclusion

HimFrontier aims to make defence, cybersecurity, and global affairs information accessible through a unified and interactive platform. Stay informed, explore global developments, and stay ahead.

<h5 align="center">
  🛡️ <span style="color:#FF7A18;">HimFrontier</span>
  <span style="color:#2196F3;">— Stay Informed.</span>
  <span style="color:#00C9A7;">Stay Ahead.</span> 🌍
</h5>
