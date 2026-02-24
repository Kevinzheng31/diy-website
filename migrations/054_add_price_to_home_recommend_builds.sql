-- Migration: Add price field to home_recommend_builds table
-- Created: 2025-01-24
-- Description: Adds price field for PC build pricing from database
-- WARNING: This script is idempotent and safe to run multiple times

-- ==================================================
-- 添加 price 字段
-- ==================================================
-- price 字段用于存储装机方案的价格
-- 类型：NUMERIC(10, 2)
-- 默认值：0
-- ==================================================

DO $$
BEGIN
  -- 检查字段是否存在
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'home_recommend_builds'
      AND column_name = 'price'
  ) THEN
    -- 添加 price 字段
    ALTER TABLE home_recommend_builds
    ADD COLUMN price NUMERIC(10, 2) NOT NULL DEFAULT 0;

    -- 添加注释
    COMMENT ON COLUMN home_recommend_builds.price IS '装机方案价格，精确到分';

    RAISE NOTICE '字段 price 已添加';
  ELSE
    RAISE NOTICE '字段 price 已存在，跳过';
  END IF;
END $$;

-- ==================================================
-- 添加 subtitle 字段（使用场景说明）
-- ==================================================

DO $$
BEGIN
  -- 检查字段是否存在
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'home_recommend_builds'
      AND column_name = 'subtitle'
  ) THEN
    -- 添加 subtitle 字段
    ALTER TABLE home_recommend_builds
    ADD COLUMN subtitle TEXT;

    -- 添加注释
    COMMENT ON COLUMN home_recommend_builds.subtitle IS '使用场景说明，如：办公、游戏、设计等';

    RAISE NOTICE '字段 subtitle 已添加';
  ELSE
    RAISE NOTICE '字段 subtitle 已存在，跳过';
  END IF;
END $$;

-- ==================================================
-- 验证
-- ==================================================
-- 查询表结构，确认字段已添加
SELECT 
  column_name,
  data_type,
  column_default,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'home_recommend_builds'
  AND column_name IN ('price', 'subtitle')
ORDER BY column_name;

-- ==================================================
-- 更新现有记录（可选）
-- ==================================================
-- 如果需要为现有记录设置默认价格，可以执行：
-- UPDATE home_recommend_builds
-- SET price = 0
-- WHERE price IS NULL;
