-- ── Migration: newsletter subscriber deduplication ───────────────────────────
-- Run once in your Neon SQL editor or psql before deploying newsletter.py.
--
-- The UNIQUE constraint on `email` is the hard guarantee:
--   • ON CONFLICT DO NOTHING in _save_subscriber() handles normal races.
--   • Any row that somehow slips past the Python check is still blocked here.

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id         SERIAL      PRIMARY KEY,
    email      TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_newsletter_email UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_newsletter_email
    ON newsletter_subscribers (email);
