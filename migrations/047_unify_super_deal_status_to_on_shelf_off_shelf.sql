-- P0修复：统一超级特惠商品状态为"上架/下架"语义模型
-- 将 super_deal_products 表的 is_active 字段迁移为 status 字段
-- 与 products 表保持完全一致的状态语义

-- ==================================================
-- 第一步：添加 status 字段
-- ==================================================
ALTER TABLE super_deal_products
ADD COLUMN IF NOT EXISTS status TEXT;

-- ==================================================
-- 第二步：迁移数据：is_active -> status
-- ==================================================
DO $$
BEGIN
  -- 将 is_active = true 转换为 status = 'on_shelf'（上架）
  UPDATE super_deal_products
  SET status = 'on_shelf'
  WHERE is_active = true AND status IS NULL;

  -- 将 is_active = false 转换为 status = 'off_shelf'（下架）
  UPDATE super_deal_products
  SET status = 'off_shelf'
  WHERE is_active = false AND status IS NULL;

  -- 如果 status 仍为 NULL（安全处理），默认设为 'off_shelf'
  UPDATE super_deal_products
  SET status = 'off_shelf'
  WHERE status IS NULL;

  RAISE NOTICE '超级特惠商品状态已从 is_active 迁移为 status';
END $$;

-- ==================================================
-- 第三步：添加检查约束
-- ==================================================
DO $$
BEGIN
  -- 先删除可能存在的旧约束
  ALTER TABLE super_deal_products DROP CONSTRAINT IF EXISTS super_deal_products_status_check;
  
  -- 添加新约束：status 只能是 'on_shelf' 或 'off_shelf'
  ALTER TABLE super_deal_products ADD CONSTRAINT super_deal_products_status_check 
    CHECK (status IN ('on_shelf', 'off_shelf'));
    
  RAISE NOTICE '已添加 status 检查约束';
END $$;

-- ==================================================
-- 第四步：设置 status 字段为 NOT NULL（在数据迁移完成后）
-- ==================================================
ALTER TABLE super_deal_products
ALTER COLUMN status SET NOT NULL;

-- ==================================================
-- 第五步：设置默认值
-- ==================================================
ALTER TABLE super_deal_products
ALTER COLUMN status SET DEFAULT 'on_shelf';

-- ==================================================
-- 第六步：创建索引（替换 is_active 索引）
-- ==================================================
CREATE INDEX IF NOT EXISTS idx_super_deal_products_status 
ON super_deal_products(status);

-- ==================================================
-- 第七步：添加注释
-- ==================================================
COMMENT ON COLUMN super_deal_products.status IS '商品状态：on_shelf(上架), off_shelf(下架)，与 products 表保持一致';

-- ==================================================
-- 注意：is_active 字段暂时保留，避免破坏现有代码
-- 后续可以在所有代码迁移完成后，通过单独迁移删除 is_active 字段
-- ==================================================

