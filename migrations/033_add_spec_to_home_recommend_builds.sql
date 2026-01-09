-- Migration: Add spec JSONB field to home_recommend_builds table
-- Created: 2024
-- Description: Adds spec field to store component specifications as JSON
-- WARNING: This script is idempotent and safe to run multiple times

-- ==================================================
-- 添加 spec 字段
-- ==================================================
-- spec 字段用于存储配置清单（CPU、GPU、主板等）
-- 类型：JSONB
-- 默认值：空对象 {}
-- ==================================================

DO $$
BEGIN
  -- 检查字段是否存在
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'home_recommend_builds'
      AND column_name = 'spec'
  ) THEN
    -- 添加 spec 字段
    ALTER TABLE home_recommend_builds
    ADD COLUMN spec JSONB NOT NULL DEFAULT '{}'::jsonb;

    -- 添加注释
    COMMENT ON COLUMN home_recommend_builds.spec IS '配置清单 JSON，包含 CPU、GPU、主板、内存、存储、电源、散热、机箱、风扇等字段';

    RAISE NOTICE '字段 spec 已添加';
  ELSE
    RAISE NOTICE '字段 spec 已存在，跳过';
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
  AND column_name = 'spec';

-- ==================================================
-- 示例数据（可选）
-- ==================================================
-- 如果需要为现有记录设置默认值，可以执行：
-- UPDATE home_recommend_builds
-- SET spec = '{}'::jsonb
-- WHERE spec IS NULL;

