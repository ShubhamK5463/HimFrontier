"""
Shared Flask-Limiter instance.

Imported by the application factory (app/__init__.py) which calls
limiter.init_app(app), and by any blueprint that needs to decorate
individual routes.

Key-function: always use the real client IP as resolved by ProxyFix
(request.remote_addr).  We deliberately do NOT read X-Forwarded-For
here — ProxyFix in create_app() is the single trusted source of truth
for the client IP.

Storage: controlled by the RATELIMIT_STORAGE_URI environment variable.
Defaults to in-process memory when the variable is not set — counters
reset on every restart and are not shared between Gunicorn workers.

For production set RATELIMIT_STORAGE_URI to a shared backend, e.g.:
  RATELIMIT_STORAGE_URI=redis://localhost:6379/0
"""

import os

from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

_storage_uri = os.environ.get("RATELIMIT_STORAGE_URI", "memory://")

limiter = Limiter(
    key_func=get_remote_address,   # uses request.remote_addr (set by ProxyFix)
    default_limits=[],             # no global limit — apply per-route only
    storage_uri=_storage_uri,
)
