-- Migration: fix/minimal site_settings for language management
-- Created: 2026-04-12

BEGIN;

-- 1) Ensure table exists
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  default_language TEXT NOT NULL DEFAULT 'zh' CHECK (default_language IN ('zh', 'en')),
  allow_user_language_switch BOOLEAN NOT NULL DEFAULT TRUE,
  -- keep internal system defaults stable even if UI does not expose them yet
  fallback_language TEXT NOT NULL DEFAULT 'zh' CHECK (fallback_language IN ('zh', 'en')),
  auto_translate_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  visitor_switch_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  supported_languages JSONB NOT NULL DEFAULT '["zh","en"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2) Compatibility columns if table came from older migration
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS id INTEGER,
  ADD COLUMN IF NOT EXISTS default_language TEXT DEFAULT 'zh',
  ADD COLUMN IF NOT EXISTS allow_user_language_switch BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS fallback_language TEXT DEFAULT 'zh',
  ADD COLUMN IF NOT EXISTS auto_translate_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS visitor_switch_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS supported_languages JSONB DEFAULT '["zh","en"]'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 3) Normalize one canonical row (id=1)
UPDATE public.site_settings
SET id = 1
WHERE id IS NULL;

UPDATE public.site_settings
SET
  default_language = COALESCE(default_language, 'zh'),
  fallback_language = COALESCE(fallback_language, 'zh'),
  auto_translate_enabled = COALESCE(auto_translate_enabled, FALSE),
  visitor_switch_enabled = COALESCE(visitor_switch_enabled, TRUE),
  allow_user_language_switch = COALESCE(allow_user_language_switch, visitor_switch_enabled, TRUE),
  supported_languages = COALESCE(supported_languages, '["zh","en"]'::jsonb),
  updated_at = NOW()
WHERE id = 1 OR id IS NULL;

INSERT INTO public.site_settings (
  id,
  default_language,
  allow_user_language_switch,
  fallback_language,
  auto_translate_enabled,
  visitor_switch_enabled,
  supported_languages
)
VALUES (1, 'zh', TRUE, 'zh', FALSE, TRUE, '["zh","en"]'::jsonb)
ON CONFLICT (id) DO UPDATE
SET
  default_language = COALESCE(public.site_settings.default_language, EXCLUDED.default_language),
  allow_user_language_switch = COALESCE(public.site_settings.allow_user_language_switch, EXCLUDED.allow_user_language_switch),
  fallback_language = COALESCE(public.site_settings.fallback_language, EXCLUDED.fallback_language),
  auto_translate_enabled = COALESCE(public.site_settings.auto_translate_enabled, EXCLUDED.auto_translate_enabled),
  visitor_switch_enabled = COALESCE(public.site_settings.visitor_switch_enabled, EXCLUDED.visitor_switch_enabled),
  supported_languages = COALESCE(public.site_settings.supported_languages, EXCLUDED.supported_languages),
  updated_at = NOW();

-- 4) Keep legacy singleton row compatible if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'site_settings'
      AND column_name = 'singleton'
  ) THEN
    UPDATE public.site_settings
    SET
      default_language = COALESCE(default_language, 'zh'),
      fallback_language = COALESCE(fallback_language, 'zh'),
      auto_translate_enabled = COALESCE(auto_translate_enabled, FALSE),
      visitor_switch_enabled = COALESCE(visitor_switch_enabled, TRUE),
      allow_user_language_switch = COALESCE(allow_user_language_switch, visitor_switch_enabled, TRUE),
      supported_languages = COALESCE(supported_languages, '["zh","en"]'::jsonb),
      updated_at = NOW()
    WHERE singleton = TRUE;
  END IF;
END $$;

-- 5) updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_site_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_touch_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_touch_site_settings_updated_at
BEFORE UPDATE ON public.site_settings
FOR EACH ROW
EXECUTE FUNCTION public.touch_site_settings_updated_at();

-- 6) RLS + policies (safe defaults)
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_settings_read_public" ON public.site_settings;
CREATE POLICY "site_settings_read_public"
ON public.site_settings
FOR SELECT
TO anon, authenticated
USING (TRUE);

DROP POLICY IF EXISTS "site_settings_write_auth" ON public.site_settings;
CREATE POLICY "site_settings_write_auth"
ON public.site_settings
FOR UPDATE
TO authenticated
USING (TRUE)
WITH CHECK (TRUE);

-- 7) refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';

COMMIT;
