-- Migration: Add category_id and dual price fields to home_recommend_builds
-- Created: 2026-03-25
-- Description: Supports build category selection and original/current pricing

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'home_recommend_builds'
      AND column_name = 'category_id'
  ) THEN
    ALTER TABLE home_recommend_builds
      ADD COLUMN category_id UUID REFERENCES categories(id) ON DELETE SET NULL;

    COMMENT ON COLUMN home_recommend_builds.category_id IS '鏁存満鏂规鍒嗙被锛屽叧鑱?categories(id)';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'home_recommend_builds'
      AND column_name = 'price_original'
  ) THEN
    ALTER TABLE home_recommend_builds
      ADD COLUMN price_original NUMERIC(10, 2);

    COMMENT ON COLUMN home_recommend_builds.price_original IS '鏁存満鏂规鍘熶环';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'home_recommend_builds'
      AND column_name = 'price_current'
  ) THEN
    ALTER TABLE home_recommend_builds
      ADD COLUMN price_current NUMERIC(10, 2);

    COMMENT ON COLUMN home_recommend_builds.price_current IS '鏁存満鏂规褰撳墠鍞环';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_home_recommend_builds_category_id
  ON home_recommend_builds(category_id);

-- Backfill: keep existing data consistent
UPDATE home_recommend_builds
SET
  price_current = COALESCE(price_current, price, 0),
  price_original = COALESCE(price_original, price_current, price, 0)
WHERE price_current IS NULL
   OR price_original IS NULL;

-- Keep old single price field in sync with current price
UPDATE home_recommend_builds
SET price = COALESCE(price_current, price, 0)
WHERE price_current IS NOT NULL;

