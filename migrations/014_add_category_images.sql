-- Migration: Add image fields to categories table
-- Created: 2024
-- Description: Adds image_url and icon_url fields to categories table for category image management

-- ==================================================
-- 添加图片字段到 categories 表
-- ==================================================

-- 检查并添加 image_url 字段（如果不存在）
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'categories' 
    AND column_name = 'image_url'
  ) THEN
    ALTER TABLE categories ADD COLUMN image_url TEXT;
    COMMENT ON COLUMN categories.image_url IS '分类主图 URL（用于分类卡片展示）';
  END IF;
END $$;

-- 检查并添加 icon_url 字段（如果不存在）
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'categories' 
    AND column_name = 'icon_url'
  ) THEN
    ALTER TABLE categories ADD COLUMN icon_url TEXT;
    COMMENT ON COLUMN categories.icon_url IS '分类图标 URL（预留，用于小图标展示）';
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
  AND table_name = 'categories'
  AND column_name IN ('image_url', 'icon_url')
ORDER BY column_name;

