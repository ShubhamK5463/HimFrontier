"""
Blueprint: Contact Us form submission.

Saves every message to the `contact_submissions` table and optionally
sends a notification e-mail via SMTP.

Environment variables (all optional — form still saves to DB without them):
  CONTACT_EMAIL_TO      — address that receives notification e-mails
  SMTP_HOST             — SMTP server hostname  (default: smtp.gmail.com)
  SMTP_PORT             — SMTP port             (default: 587)
  SMTP_USER             — SMTP login username
  SMTP_PASSWORD         — SMTP login password
  SMTP_FROM             — From address          (defaults to SMTP_USER)

POST /api/contact
  Body (JSON): {
    "name":         "Arjun Mehta",
    "email":        "arjun@example.com",
    "organisation": "DRDO",          (optional)
    "subject":      "General Enquiry",
    "message":      "Hello…"
  }
  Returns:
    200  { "success": true,  "message": "…" }
    400  { "success": false, "message": "…" }   (validation errors)
    500  { "success": false, "message": "…" }   (server error)
"""

import html
import os
import ssl
import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from email_validator import validate_email, EmailNotValidError
from flask import Blueprint, request, jsonify

import app.services.contact as svc
from app.limiter import limiter

contact_bp = Blueprint("contact", __name__)
logger = logging.getLogger(__name__)


# ── Validation helpers ────────────────────────────────────────────────────────

def _is_valid_email(email: str) -> bool:
    try:
        valid = validate_email(email, check_deliverability=False)
    except EmailNotValidError:
        return False
    tld = valid.domain.rsplit(".", 1)[-1]
    return len(tld) >= 2


def _validate(data: dict) -> str | None:
    name    = (data.get("name")    or "").strip()
    email   = (data.get("email")   or "").strip()
    message = (data.get("message") or "").strip()

    if not name:
        return "Full name is required."
    if len(name) > 200:
        return "Name is too long (max 200 characters)."
    if not _is_valid_email(email):
        return "A valid email address is required."
    if len(email) > 320:
        return "Email address is too long."
    if not message or len(message) < 10:
        return "Message must be at least 10 characters."
    if len(message) > 1000:
        return "Message exceeds the 1000-character limit."
    return None


# ── SMTP helpers ──────────────────────────────────────────────────────────────

def _send_notification(name: str, email: str, organisation: str,
                       subject: str, message: str) -> None:
    """Send a plain-text + HTML notification e-mail. Silently skips if SMTP not configured."""
    to_addr   = os.environ.get("CONTACT_EMAIL_TO", "").strip()
    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", 587))
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASSWORD", "").strip()
    from_addr = os.environ.get("SMTP_FROM", smtp_user).strip()

    if not all([to_addr, smtp_user, smtp_pass]):
        logger.info("SMTP not configured — skipping notification e-mail.")
        return

    plain = (
        f"New contact message via HimFrontier\n"
        f"{'─' * 40}\n"
        f"Name:         {name}\n"
        f"Email:        {email}\n"
        f"Organisation: {organisation or '—'}\n"
        f"Subject:      {subject}\n"
        f"{'─' * 40}\n"
        f"{message}\n"
    )

    e_name  = html.escape(name)
    e_email = html.escape(email)
    e_org   = html.escape(organisation) if organisation else "—"
    e_subj  = html.escape(subject)
    e_msg   = html.escape(message)

    html_body = f"""
    <html><body style="font-family:sans-serif;color:#222;max-width:600px">
      <h2 style="color:#c0392b">New Contact Message — HimFrontier</h2>
      <table style="border-collapse:collapse;width:100%">
        <tr><td style="padding:6px 12px;background:#f5f5f5;font-weight:bold;width:140px">Name</td>
            <td style="padding:6px 12px">{e_name}</td></tr>
        <tr><td style="padding:6px 12px;background:#f5f5f5;font-weight:bold">Email</td>
            <td style="padding:6px 12px"><a href="mailto:{e_email}">{e_email}</a></td></tr>
        <tr><td style="padding:6px 12px;background:#f5f5f5;font-weight:bold">Organisation</td>
            <td style="padding:6px 12px">{e_org}</td></tr>
        <tr><td style="padding:6px 12px;background:#f5f5f5;font-weight:bold">Subject</td>
            <td style="padding:6px 12px">{e_subj}</td></tr>
      </table>
      <h3 style="margin-top:24px">Message</h3>
      <p style="background:#fafafa;padding:16px;border-left:4px solid #c0392b;white-space:pre-wrap">{e_msg}</p>
    </body></html>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"[HimFrontier] New message — {subject} from {name}"
    msg["From"]    = from_addr
    msg["To"]      = to_addr
    msg.attach(MIMEText(plain, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    try:
        ssl_ctx = ssl.create_default_context()   # verifies cert chain + hostname
        with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as srv:
            srv.ehlo()
            srv.starttls(context=ssl_ctx)
            srv.login(smtp_user, smtp_pass)
            srv.sendmail(from_addr, [to_addr], msg.as_string())
        logger.info("Contact notification sent to %s", to_addr)
    except Exception as exc:
        logger.error("Failed to send contact notification e-mail: %s", exc)


def _send_reply(to_addr: str, subject: str, message: str,
                smtp_host: str, smtp_port: int, smtp_user: str,
                smtp_pass: str, from_addr: str) -> None:
    html_body = f"""
    <html><body style="font-family:sans-serif;color:#222;max-width:600px">
      <p style="white-space:pre-wrap">{html.escape(message)}</p>
      <hr style="margin-top:32px;border:none;border-top:1px solid #eee">
      <p style="color:#888;font-size:12px">This message was sent by HimFrontier Admin.</p>
    </body></html>
    """
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject or "Reply from HimFrontier"
    msg["From"]    = from_addr
    msg["To"]      = to_addr
    msg.attach(MIMEText(message, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    ssl_ctx = ssl.create_default_context()       # verifies cert chain + hostname
    with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as srv:
        srv.ehlo()
        srv.starttls(context=ssl_ctx)
        srv.login(smtp_user, smtp_pass)
        srv.sendmail(from_addr, [to_addr], msg.as_string())


# ── Public route ──────────────────────────────────────────────────────────────

@contact_bp.route("/api/contact", methods=["POST"])
@limiter.limit("5 per minute; 20 per hour")
def submit_contact():
    data = request.get_json(silent=True) or {}

    error = _validate(data)
    if error:
        return jsonify(success=False, message=error), 400

    name         = data["name"].strip()
    email        = data["email"].strip()
    organisation = (data.get("organisation") or "").strip()
    subject      = (data.get("subject") or "General Enquiry").strip()
    message      = data["message"].strip()
    ip           = request.remote_addr or ""

    try:
        submission = svc.save_submission(name, email, organisation, subject, message, ip)
    except Exception as exc:
        logger.error("DB error saving contact submission: %s", exc)
        return jsonify(
            success=False,
            message="We couldn't save your message right now. Please try again shortly."
        ), 500

    try:
        _send_notification(name, email, organisation, subject, message)
    except Exception as exc:
        logger.warning("Notification e-mail error (non-fatal): %s", exc)

    return jsonify(
        success=True,
        id=submission.id,
        message="Thank you! Your message has been received. We'll get back to you within 24–48 hours."
    ), 200


# ── Admin routes ──────────────────────────────────────────────────────────────

@contact_bp.route("/api/admin/contact", methods=["GET"])
def admin_list_contact():
    result = svc.admin_list(
        status = request.args.get("status", "").strip(),
        q      = request.args.get("q",      "").strip(),
        page   = int(request.args.get("page", 1)),
    )
    resp = jsonify({
        "items":     [svc.serialise(r) for r in result["items"]],
        "total":     result["total"],
        "page":      result["page"],
        "page_size": result["page_size"],
    })
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    resp.headers["Pragma"] = "no-cache"
    return resp


@contact_bp.route("/api/admin/contact/<int:sub_id>/read", methods=["PATCH"])
def admin_mark_contact_read(sub_id):
    data    = request.get_json(silent=True) or {}
    is_read = bool(data.get("is_read", True))

    submission = svc.admin_get(sub_id)
    if not submission:
        return jsonify({"error": "Submission not found"}), 404

    submission = svc.mark_read(submission, is_read)
    return jsonify({"id": submission.id, "is_read": submission.is_read})


@contact_bp.route("/api/admin/contact/<int:sub_id>", methods=["DELETE"])
def admin_delete_contact(sub_id):
    submission = svc.admin_get(sub_id)
    if not submission:
        return jsonify({"error": "Submission not found"}), 404

    svc.delete_submission(submission)
    return jsonify({"deleted": sub_id})


@contact_bp.route("/api/admin/contact/reply", methods=["POST"])
def admin_reply_contact():
    data    = request.get_json(silent=True) or {}
    to_addr = (data.get("to")      or "").strip()
    subject = (data.get("subject") or "").strip()
    message = (data.get("message") or "").strip()
    sub_id  = data.get("submission_id")

    if not to_addr or not message:
        return jsonify({"error": "to and message are required"}), 400
    if not _is_valid_email(to_addr):
        return jsonify({"error": "Invalid recipient email address."}), 400

    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", 587))
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASSWORD", "").strip()
    from_addr = os.environ.get("SMTP_FROM", smtp_user).strip()

    if not all([smtp_user, smtp_pass, from_addr]):
        return jsonify({"error": "SMTP not configured — set SMTP_USER, SMTP_PASSWORD, and SMTP_FROM in .env"}), 503

    try:
        _send_reply(to_addr, subject, message, smtp_host, smtp_port, smtp_user, smtp_pass, from_addr)
    except Exception as exc:
        logger.error("Failed to send reply e-mail: %s", exc)
        return jsonify({"error": "Failed to send e-mail. Check server logs."}), 500

    if sub_id:
        submission = svc.admin_get(sub_id)
        if submission:
            svc.mark_read(submission, True)

    return jsonify({"success": True, "message": f"Reply sent to {to_addr}."})
