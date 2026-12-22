-- ============================================================
--  HimFrontier — Migration: Add is_trending_now
--  Run once against your Neon (PostgreSQL) database.
--  Safe to re-run: all statements use IF NOT EXISTS / IF EXISTS.
-- ============================================================

-- ── 1. indian_defence table ──────────────────────────────────

ALTER TABLE indian_defence
  ADD COLUMN IF NOT EXISTS is_trending_now BOOLEAN NOT NULL DEFAULT FALSE;

-- Composite index: fast lookup for Indian Defence + Cyber trending sidebars
-- Covers: status='published' AND is_trending_now=TRUE AND category IN (...)
CREATE INDEX IF NOT EXISTS idx_id_status_is_trending_now_category
  ON indian_defence (status, is_trending_now, category);

-- ── 2. world_news table ──────────────────────────────────────

ALTER TABLE world_news
  ADD COLUMN IF NOT EXISTS is_trending_now BOOLEAN NOT NULL DEFAULT FALSE;

-- Composite index: fast lookup for World News trending sidebar
-- Covers: status='published' AND is_trending_now=TRUE
CREATE INDEX IF NOT EXISTS idx_wn_status_is_trending_now
  ON world_news (status, is_trending_now, created_at);

-- ── 3. Verify ────────────────────────────────────────────────

-- After running, confirm the columns exist:
-- SELECT column_name, data_type, column_default
-- FROM information_schema.columns
-- WHERE table_name IN ('indian_defence', 'world_news')
--   AND column_name = 'is_trending_now';
