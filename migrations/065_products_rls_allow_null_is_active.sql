-- Migration: 允许 is_active 为 NULL 时仍可被公开读取（视为上架）
-- 根因：064 之前或未执行 UPDATE 时，products.is_active 可能为 NULL，RLS (is_active = true) 会过滤掉全部
-- 策略：只排除明确下架（is_active = false），NULL 与 true 均可见

DROP POLICY IF EXISTS "Public can view active products" ON products;
CREATE POLICY "Public can view active products"
    ON products FOR SELECT TO anon, authenticated
    USING (COALESCE(is_active, true) = true);
