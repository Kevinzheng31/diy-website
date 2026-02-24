-- Migration: 自动修复 products 表结构与产品可见性
-- 问题：部分环境无 is_active 或为 NULL，或仍有 status 列，导致前台 0 条、Admin 上下架无效
-- 要求：仅用 is_active 控制上下架；迁移可重复执行（幂等）

-- ========== STEP 0 — 确保 is_active 列存在 ==========
-- 兼容“从未执行 056”或“表从别处同步缺少 is_active”的环境
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- ========== STEP 1 — 数据修复：所有已有商品视为上架 ==========
UPDATE products
SET is_active = true
WHERE is_active IS NULL;

-- ========== STEP 2 — 停止使用 status：删除依赖触发器 ==========
DROP TRIGGER IF EXISTS trigger_auto_update_product_status ON products;

-- ========== STEP 3 — RLS：公开只读按 is_active = true ==========
DROP POLICY IF EXISTS "Public can view active products" ON products;
CREATE POLICY "Public can view active products"
    ON products FOR SELECT TO anon, authenticated
    USING (is_active = true);

-- ========== STEP 4 — 删除旧 status 约束与列 ==========
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
ALTER TABLE products DROP COLUMN IF EXISTS status;

-- ========== STEP 4b — 重写 validate_product_consistency：改用 is_active，并恢复触发器 ==========
CREATE OR REPLACE FUNCTION validate_product_consistency()
RETURNS TRIGGER AS $$
DECLARE
    v_type_domain TEXT;
    v_category_domain TEXT;
BEGIN
    IF NEW.type_code IS NOT NULL THEN
        SELECT domain INTO v_type_domain
        FROM product_types WHERE code = NEW.type_code AND is_active = true;
        IF v_type_domain IS NULL THEN
            RAISE EXCEPTION 'Invalid type_code: % (not found or inactive)', NEW.type_code;
        END IF;
        IF NEW.domain != v_type_domain THEN
            RAISE EXCEPTION 'Domain mismatch: product (%) != type (%)', NEW.domain, v_type_domain;
        END IF;
    END IF;
    IF NEW.category_id IS NOT NULL THEN
        SELECT domain INTO v_category_domain
        FROM categories WHERE id = NEW.category_id AND is_active = true;
        IF v_category_domain IS NULL THEN
            RAISE EXCEPTION 'Invalid category_id: % (not found or inactive)', NEW.category_id;
        END IF;
        IF NEW.domain != v_category_domain THEN
            RAISE EXCEPTION 'Domain mismatch: product (%) != category (%)', NEW.domain, v_category_domain;
        END IF;
    END IF;
    IF NEW.is_active = true AND (OLD IS NULL OR OLD.is_active IS DISTINCT FROM true) THEN
        IF NEW.published_at IS NULL THEN
            NEW.published_at := now();
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_validate_product_consistency ON products;
CREATE TRIGGER trigger_validate_product_consistency
    BEFORE INSERT OR UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION validate_product_consistency();

-- ========== STEP 5 — 索引（可选，便于按 is_active 筛选） ==========
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);

-- ========== STEP 6 — 自检：必须全部为 true ==========
DO $$
DECLARE
  bad_count INT;
BEGIN
  SELECT COUNT(*) INTO bad_count FROM products WHERE is_active IS NOT TRUE;
  IF bad_count > 0 THEN
    RAISE EXCEPTION 'Migration 064 自检失败: 仍有 % 条商品 is_active 不为 true', bad_count;
  END IF;
  RAISE NOTICE 'Migration 064 自检通过: 所有商品 is_active = true';
END $$;
