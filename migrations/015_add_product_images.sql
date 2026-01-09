-- Migration: Add image fields to products table
-- Created: 2024
-- Description: Adds main_image_url and gallery fields to products table for product image management

-- ==================================================
-- 添加图片字段到 products 表
-- ==================================================

-- 检查并添加 main_image_url 字段（如果不存在）
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'products' 
    AND column_name = 'main_image_url'
  ) THEN
    ALTER TABLE products ADD COLUMN main_image_url TEXT;
    COMMENT ON COLUMN products.main_image_url IS '商品主图 URL（用于商品卡片和列表展示）';
  END IF;
END $$;

-- 检查并添加 gallery 字段（如果不存在）
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'products' 
    AND column_name = 'gallery'
  ) THEN
    ALTER TABLE products ADD COLUMN gallery JSONB DEFAULT '[]'::jsonb;
    COMMENT ON COLUMN products.gallery IS '商品图片画廊（JSON 数组，存储多张图片 URL）';
  END IF;
END $$;

-- ==================================================
-- 验证字段添加
-- ==================================================
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'products'
  AND column_name IN ('main_image_url', 'gallery')
ORDER BY column_name;

