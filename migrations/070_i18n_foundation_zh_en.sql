-- Migration: i18n foundation (zh/en) for settings, profiles, and dynamic content
-- Created: 2026-04-12

BEGIN;

-- 1) Site settings for language management
CREATE TABLE IF NOT EXISTS site_settings (
  singleton BOOLEAN PRIMARY KEY DEFAULT TRUE,
  default_language TEXT NOT NULL DEFAULT 'zh' CHECK (default_language IN ('zh', 'en')),
  fallback_language TEXT NOT NULL DEFAULT 'zh' CHECK (fallback_language IN ('zh', 'en')),
  auto_translate_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  visitor_switch_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  supported_languages JSONB NOT NULL DEFAULT '["zh","en"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO site_settings (singleton)
VALUES (TRUE)
ON CONFLICT (singleton) DO NOTHING;

-- 2) User preferred language
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS preferred_language TEXT CHECK (preferred_language IN ('zh', 'en'));

-- 3) Categories i18n fields
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS name_zh TEXT,
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS name_en_manual BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE categories
SET
  name_zh = COALESCE(name_zh, name),
  name_en = COALESCE(name_en, name)
WHERE name IS NOT NULL;

-- 4) Products i18n fields
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS name_zh TEXT,
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS name_en_manual BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS subtitle_zh TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en_manual BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS description_zh TEXT,
  ADD COLUMN IF NOT EXISTS description_en TEXT,
  ADD COLUMN IF NOT EXISTS description_en_manual BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE products
SET
  name_zh = COALESCE(name_zh, name),
  name_en = COALESCE(name_en, name),
  subtitle_zh = COALESCE(subtitle_zh, subtitle),
  subtitle_en = COALESCE(subtitle_en, subtitle),
  description_zh = COALESCE(description_zh, description),
  description_en = COALESCE(description_en, description);

-- 5) Banners i18n fields
ALTER TABLE banners
  ADD COLUMN IF NOT EXISTS title_zh TEXT,
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS title_en_manual BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS subtitle_zh TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en_manual BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE banners
SET
  title_zh = COALESCE(title_zh, title),
  title_en = COALESCE(title_en, title),
  subtitle_zh = COALESCE(subtitle_zh, subtitle),
  subtitle_en = COALESCE(subtitle_en, subtitle);

-- 6) Home recommend builds i18n fields
ALTER TABLE home_recommend_builds
  ADD COLUMN IF NOT EXISTS title_zh TEXT,
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS title_en_manual BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS subtitle_zh TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en_manual BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS description_zh TEXT,
  ADD COLUMN IF NOT EXISTS description_en TEXT,
  ADD COLUMN IF NOT EXISTS description_en_manual BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE home_recommend_builds
SET
  title_zh = COALESCE(title_zh, title),
  title_en = COALESCE(title_en, title),
  subtitle_zh = COALESCE(subtitle_zh, subtitle),
  subtitle_en = COALESCE(subtitle_en, subtitle),
  description_zh = COALESCE(description_zh, description),
  description_en = COALESCE(description_en, description);

COMMIT;

