"""
Blueprint: Newsletter subscription via Mailchimp.

Environment variables required:
  MAILCHIMP_API_KEY   — your Mailchimp API key  (e.g. abc123…-us21)
  MAILCHIMP_LIST_ID   — the Audience / List ID to subscribe to
  MAILCHIMP_SERVER    — the server prefix from your API key  (e.g. us21)

POST /api/subscribe
  Body (JSON): { "email": "user@example.com" }
  Returns:
    200  { "success": true,  "message": "…" }
    4xx  { "success": false, "message": "…" }
    500  { "success": false, "message": "…" }  — unexpected Mailchimp / runtime error
    503  { "success": false, "message": "…" }  — Mailchimp credentials not configured
"""

import base64
import os
import json
import hashlib
import logging
import urllib.request
import urllib.error

from email_validator import validate_email, EmailNotValidError
from flask import Blueprint, request, jsonify

import app.services.newsletter as svc
from app.limiter import limiter

newsletter_bp = Blueprint("newsletter", __name__)
logger = logging.getLogger(__name__)


# ── Mailchimp I/O (stays in blueprint — external service call) ────────────────

class _MailchimpNotConfigured(Exception):
    pass


def _mailchimp_subscribe(email: str) -> tuple[bool, str]:
    api_key = os.environ.get("MAILCHIMP_API_KEY", "").strip()
    list_id = os.environ.get("MAILCHIMP_LIST_ID", "").strip()
    server  = os.environ.get("MAILCHIMP_SERVER",  "").strip()

    if not api_key or not list_id or not server:
        raise _MailchimpNotConfigured("Newsletter service is not configured yet.")

    member_id = hashlib.md5(email.encode()).hexdigest()
    url = f"https://{server}.api.mailchimp.com/3.0/lists/{list_id}/members/{member_id}"

    payload     = json.dumps({"email_address": email, "status_if_new": "subscribed", "status": "subscribed"}).encode()
    credentials = base64.b64encode(f"anystring:{api_key}".encode()).decode()
    req = urllib.request.Request(url, data=payload, method="PUT", headers={
        "Content-Type":  "application/json",
        "Authorization": f"Basic {credentials}",
    })

    try:
        with urllib.request.urlopen(req) as resp:
            body   = json.loads(resp.read().decode())
        status = body.get("status", "")
        if status in ("subscribed", "pending"):
            return True, "You're subscribed! Welcome to the Intelligence Briefing."
        return False, "Something went wrong. Please try again."

    except urllib.error.HTTPError as exc:
        try:
            err    = json.loads(exc.read().decode())
            detail = err.get("detail", "")
            title  = err.get("title", "")
            if exc.code == 400 and "already" in detail.lower():
                return True, "You're already subscribed — good to have you!"
            return False, detail or title or "Subscription failed."
        except Exception:
            return False, f"Mailchimp error {exc.code}."
    except Exception as exc:
        return False, f"Unexpected error: {exc}"


# ── Route ─────────────────────────────────────────────────────────────────────

@newsletter_bp.route("/api/subscribe", methods=["POST"])
@limiter.limit("3 per minute; 10 per hour")
def subscribe():
    data  = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip()

    try:
        valid = validate_email(email, check_deliverability=False)
        tld   = valid.domain.rsplit(".", 1)[-1]
        if len(tld) < 2:
            raise EmailNotValidError("TLD too short")
        email = valid.normalized
    except EmailNotValidError:
        return jsonify(success=False, message="Please enter a valid email address."), 400

    try:
        if svc.is_already_subscribed(email):
            return jsonify(success=True, message="You're already subscribed — good to have you!"), 200
    except Exception as exc:
        logger.error("DB check failed during subscribe: %s", exc)

    try:
        success, message = _mailchimp_subscribe(email)
    except _MailchimpNotConfigured as exc:
        logger.warning("Mailchimp not configured: %s", exc)
        return jsonify(success=False, message=str(exc)), 503

    if not success:
        return jsonify(success=False, message=message), 500

    try:
        svc.save_subscriber(email)
    except Exception as exc:
        logger.error("Failed to save subscriber locally: %s", exc)

    return jsonify(success=True, message=message), 200
