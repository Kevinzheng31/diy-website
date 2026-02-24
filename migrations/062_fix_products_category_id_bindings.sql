-- =====================================================
-- 062_fix_products_category_id_bindings.sql
-- 修复 products.category_id 绑定，使外设筛选能正确返回商品
-- 规则：只更新 category_id IS NULL 的记录，不覆盖已有正确分类
-- =====================================================

-- STEP 1 — 确认数据库结构：products 表必须有 category_id 且引用 categories(id)
ALTER TABLE products
ADD COLUMN IF NOT EXISTS category_id UUID DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    WHERE t.relname = 'products' AND c.conname = 'products_category_id_fkey'
  ) THEN
    ALTER TABLE products
    ADD CONSTRAINT products_category_id_fkey
      FOREIGN KEY (category_id)
      REFERENCES categories(id)
      ON DELETE SET NULL
      ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
COMMENT ON COLUMN products.category_id IS 'Foreign key to categories table (leaf category only for peripherals)';

-- STEP 2 — 按名称规则修复 category_id 为 NULL 的商品（顺序：先细粒度再粗粒度，避免误绑）
-- 使用 slug IN ('monitor','monitors') 等兼容现有 056 命名

-- 2.1 摄像头（webcam）
UPDATE products
SET category_id = (SELECT id FROM categories WHERE slug = 'webcam' AND domain IN ('peripherals','peripheral') AND is_active = true LIMIT 1)
WHERE category_id IS NULL
  AND (name ILIKE '%Facecam%' OR name ILIKE '%webcam%' OR name ILIKE '%camera%' OR name ILIKE '%Brio%');

-- 2.2 耳机（headset）
UPDATE products
SET category_id = (SELECT id FROM categories WHERE slug IN ('headset','headsets') AND domain IN ('peripherals','peripheral') AND is_active = true LIMIT 1)
WHERE category_id IS NULL
  AND (name ILIKE '%headset%' OR name ILIKE '%BlackShark%' OR name ILIKE '%HyperX%'
       OR (name ILIKE '%Lightspeed%' AND name NOT ILIKE '%Superlight%'));

-- 2.3 显示器（monitor）
UPDATE products
SET category_id = (SELECT id FROM categories WHERE slug IN ('monitor','monitors') AND domain IN ('peripherals','peripheral') AND is_active = true LIMIT 1)
WHERE category_id IS NULL
  AND (name ILIKE '%monitor%' OR name ILIKE '%OLED%' OR name ILIKE '%ROG%' OR name ILIKE '%MPG%' OR name ILIKE '%QD-OLED%');

-- 2.4 鼠标（mouse）
UPDATE products
SET category_id = (SELECT id FROM categories WHERE slug IN ('mouse','mice') AND domain IN ('peripherals','peripheral') AND is_active = true LIMIT 1)
WHERE category_id IS NULL
  AND (name ILIKE '%mouse%' OR name ILIKE '%Logitech%' OR name ILIKE '%Viper%' OR name ILIKE '%Superlight%');

-- STEP 4 — 验证查询（执行后人工检查：显示器→monitor/monitors，鼠标→mouse/mice，摄像头→webcam，耳机→headset/headsets）
SELECT
  p.name,
  c.slug AS category_slug
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
WHERE p.domain IN ('peripherals','peripheral')
ORDER BY c.slug NULLS LAST, p.name;
