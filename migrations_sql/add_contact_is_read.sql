-- Migration: add is_read column to contact_submissions
-- Run once against your PostgreSQL database.

ALTER TABLE contact_submissions
  ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_contact_submissions_is_read
  ON contact_submissions (is_read);
