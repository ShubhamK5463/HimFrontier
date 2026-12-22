-- Migration: add body and tag columns to world_news
-- Run once against your Neon database:
--   psql $DATABASE_URL -f migrations/add_body_tag_to_world_news.sql
--
-- Safe to re-run — uses IF NOT EXISTS / column-existence guards.

ALTER TABLE world_news
  ADD COLUMN IF NOT EXISTS body TEXT        NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tag  TEXT        NOT NULL DEFAULT '';
