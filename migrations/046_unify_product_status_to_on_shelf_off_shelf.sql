-- P0修复：统一商品状态为"上架/下架"语义模型
-- 将 status 字段的值从 'active'/'inactive'/'hidden'/'disabled' 统一为 'on_shelf'/'off_shelf'

DO $$
BEGIN
  -- 将 'active' 转换为 'on_shelf'（上架）
  UPDATE products
  SET status = 'on_shelf'
  WHERE status = 'active';

  -- 将 'inactive'、'hidden'、'disabled' 统一转换为 'off_shelf'（下架）
  UPDATE products
  SET status = 'off_shelf'
  WHERE status IN ('inactive', 'hidden', 'disabled');

  -- 如果存在其他未知状态值，也统一转换为 'off_shelf'（安全处理）
  UPDATE products
  SET status = 'off_shelf'
  WHERE status NOT IN ('on_shelf', 'off_shelf');

  RAISE NOTICE '商品状态已统一为 on_shelf/off_shelf';
END $$;

-- 添加检查约束，确保 status 只能是 'on_shelf' 或 'off_shelf'
DO $$
BEGIN
  -- 先删除可能存在的旧约束
  ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
  
  -- 添加新约束
  ALTER TABLE products ADD CONSTRAINT products_status_check 
    CHECK (status IN ('on_shelf', 'off_shelf'));
    
  RAISE NOTICE '已添加 status 检查约束';
END $$;

