"""
HimFrontier — development entry point.

Run with:
    python run.py
    flask --app run:app run --debug

Production (gunicorn):
    gunicorn "run:app" --bind 0.0.0.0:8000
"""

import os
from dotenv import load_dotenv

# Single source of truth for .env loading.
# create_app() intentionally does NOT call load_dotenv() — environment
# variables must already be set before the factory runs.  In production
# (gunicorn, Docker, etc.) inject them via the process environment instead;
# python-dotenv is a dev convenience only.
load_dotenv()

from app import create_app

app = create_app()

if __name__ == "__main__":
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(debug=debug, use_reloader=False)
