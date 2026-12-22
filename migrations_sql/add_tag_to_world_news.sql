-- Migration: add tag column to world_news table
-- Run once against your database

ALTER TABLE world_news
  ADD COLUMN IF NOT EXISTS tag TEXT NOT NULL DEFAULT '';
