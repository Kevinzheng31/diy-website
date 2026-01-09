-- Migration: Ensure image_url field exists in products table
-- Created: 2024
-- Description: Adds image_url field to products table if it doesn't exist

-- ==================================================
-- 确保 products 表有 image_url 字段
-- ==================================================

-- 检查并添加 image_url 字段（如果不存在）
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'products' 
    AND column_name = 'image_url'
  ) THEN
    ALTER TABLE products ADD COLUMN image_url TEXT;
    COMMENT ON COLUMN products.image_url IS '商品图片 URL（用于商品卡片和列表展示）';
  END IF;
END $$;

-- ==================================================
-- 验证字段存在
-- ==================================================
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'products'
  AND column_name = 'image_url';

