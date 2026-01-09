-- Migration: Add time fields and standardize column names for home_daily_deals table
-- Created: 2024
-- Description: Adds start_at and end_at fields, and renames sort to order_index for consistency

-- ==================================================
-- 1. 添加时间字段（如果不存在）
-- ==================================================
DO $$
BEGIN
  -- 添加 start_at 字段（如果不存在）
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'home_daily_deals' 
    AND column_name = 'start_at'
  ) THEN
    ALTER TABLE home_daily_deals 
    ADD COLUMN start_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW();
    
    COMMENT ON COLUMN home_daily_deals.start_at IS '折扣开始时间';
  END IF;

  -- 添加 end_at 字段（如果不存在）
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'home_daily_deals' 
    AND column_name = 'end_at'
  ) THEN
    ALTER TABLE home_daily_deals 
    ADD COLUMN end_at TIMESTAMP WITH TIME ZONE NULL;
    
    COMMENT ON COLUMN home_daily_deals.end_at IS '折扣结束时间（NULL 表示长期有效）';
  END IF;
END $$;

-- ==================================================
-- 2. 统一字段名：sort -> order_index（如果 sort 存在且 order_index 不存在）
-- ==================================================
DO $$
BEGIN
  -- 如果 sort 字段存在且 order_index 不存在，则重命名
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'home_daily_deals' 
    AND column_name = 'sort'
  ) AND NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'home_daily_deals' 
    AND column_name = 'order_index'
  ) THEN
    ALTER TABLE home_daily_deals 
    RENAME COLUMN sort TO order_index;
    
    COMMENT ON COLUMN home_daily_deals.order_index IS '排序索引，数字越小越靠前';
  END IF;
END $$;

-- ==================================================
-- 3. 创建时间相关索引
-- ==================================================
CREATE INDEX IF NOT EXISTS idx_home_daily_deals_start_at ON home_daily_deals(start_at);
CREATE INDEX IF NOT EXISTS idx_home_daily_deals_end_at ON home_daily_deals(end_at);
CREATE INDEX IF NOT EXISTS idx_home_daily_deals_time_range ON home_daily_deals(start_at, end_at);

-- ==================================================
-- 4. 更新现有数据：为没有 start_at 的记录设置默认值
-- ==================================================
UPDATE home_daily_deals 
SET start_at = COALESCE(start_at, NOW())
WHERE start_at IS NULL;


