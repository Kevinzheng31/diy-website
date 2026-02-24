-- Migration: 外设子分类 slug 统一为单数，与前端参数一致（幂等，可重复执行）
-- 问题：前端传 category=monitor，数据库可能为 monitors；或同时存在 monitor 与 monitors 导致 UNIQUE 冲突
-- 规范：monitor, webcam, headset, mouse, keyboard（单数）
-- 约束：不删除 product，不新建分类，只迁移 FK 并删除重复 slug

-- ========== STEP 0 — 临时移除 products 触发器，避免引用已废弃的 status 列 ==========
-- validate_product_consistency() 内使用 NEW.status/OLD.status，若 status 已删会报错
DROP TRIGGER IF EXISTS trigger_validate_product_consistency ON products;

-- ========== STEP 1 — 合并重复 slug（单数已存在时：products 指向单数，再删复数行）==========
DO $$
DECLARE
  id_plural   UUID;
  id_singular UUID;
BEGIN
  -- monitor / monitors
  SELECT id INTO id_plural   FROM categories WHERE slug = 'monitors' AND domain IN ('peripherals','peripheral') LIMIT 1;
  SELECT id INTO id_singular FROM categories WHERE slug = 'monitor'  AND domain IN ('peripherals','peripheral') LIMIT 1;
  IF id_plural IS NOT NULL AND id_singular IS NOT NULL THEN
    UPDATE products SET category_id = id_singular WHERE category_id = id_plural;
    DELETE FROM categories WHERE id = id_plural;
  ELSIF id_plural IS NOT NULL THEN
    UPDATE categories SET slug = 'monitor' WHERE id = id_plural;
  END IF;

  -- headset / headsets
  SELECT id INTO id_plural   FROM categories WHERE slug = 'headsets' AND domain IN ('peripherals','peripheral') LIMIT 1;
  SELECT id INTO id_singular FROM categories WHERE slug = 'headset'  AND domain IN ('peripherals','peripheral') LIMIT 1;
  IF id_plural IS NOT NULL AND id_singular IS NOT NULL THEN
    UPDATE products SET category_id = id_singular WHERE category_id = id_plural;
    DELETE FROM categories WHERE id = id_plural;
  ELSIF id_plural IS NOT NULL THEN
    UPDATE categories SET slug = 'headset' WHERE id = id_plural;
  END IF;

  -- mouse / mice
  SELECT id INTO id_plural   FROM categories WHERE slug = 'mice' AND domain IN ('peripherals','peripheral') LIMIT 1;
  SELECT id INTO id_singular FROM categories WHERE slug = 'mouse' AND domain IN ('peripherals','peripheral') LIMIT 1;
  IF id_plural IS NOT NULL AND id_singular IS NOT NULL THEN
    UPDATE products SET category_id = id_singular WHERE category_id = id_plural;
    DELETE FROM categories WHERE id = id_plural;
  ELSIF id_plural IS NOT NULL THEN
    UPDATE categories SET slug = 'mouse' WHERE id = id_plural;
  END IF;

  -- keyboard / keyboards
  SELECT id INTO id_plural   FROM categories WHERE slug = 'keyboards' AND domain IN ('peripherals','peripheral') LIMIT 1;
  SELECT id INTO id_singular FROM categories WHERE slug = 'keyboard'  AND domain IN ('peripherals','peripheral') LIMIT 1;
  IF id_plural IS NOT NULL AND id_singular IS NOT NULL THEN
    UPDATE products SET category_id = id_singular WHERE category_id = id_plural;
    DELETE FROM categories WHERE id = id_plural;
  ELSIF id_plural IS NOT NULL THEN
    UPDATE categories SET slug = 'keyboard' WHERE id = id_plural;
  END IF;
END $$;

-- ========== STEP 2 — 自检：slug 唯一，无重复 ==========
DO $$
DECLARE
  dup_count INT;
BEGIN
  SELECT COUNT(*) INTO dup_count
  FROM (
    SELECT slug FROM categories GROUP BY slug HAVING COUNT(*) > 1
  ) t;
  IF dup_count > 0 THEN
    RAISE EXCEPTION 'Migration 063 自检失败: 存在重复 slug，违反 categories_slug_key';
  END IF;
  RAISE NOTICE 'Migration 063 自检通过: categories.slug 无重复';
END $$;
