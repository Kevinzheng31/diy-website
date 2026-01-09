-- Migration: Fix daily deals fields - ensure order_index exists and all required fields
-- Created: 2024
-- Description: Ensures order_index field exists (adds if missing), keeps sort for compatibility

-- ==================================================
-- 1. 确保 order_index 字段存在（如果不存在，则添加）
-- ==================================================
DO $$
BEGIN
  -- 如果 order_index 不存在，则添加
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'home_daily_deals' 
    AND column_name = 'order_index'
  ) THEN
    -- 添加 order_index 字段
    ALTER TABLE home_daily_deals 
    ADD COLUMN order_index INTEGER NOT NULL DEFAULT 0;
    
    -- 如果 sort 字段存在，将 sort 的值复制到 order_index
    IF EXISTS (
      SELECT 1 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'home_daily_deals' 
      AND column_name = 'sort'
    ) THEN
      UPDATE home_daily_deals 
      SET order_index = sort 
      WHERE order_index = 0;
    END IF;
    
    COMMENT ON COLUMN home_daily_deals.order_index IS '排序索引，数字越小越靠前';
    
    -- 创建索引
    CREATE INDEX IF NOT EXISTS idx_home_daily_deals_order_index ON home_daily_deals(order_index);
  END IF;
END $$;

-- ==================================================
-- 2. 确保 start_at 字段存在（如果不存在，则添加）
-- ==================================================
DO $$
BEGIN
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
    
    CREATE INDEX IF NOT EXISTS idx_home_daily_deals_start_at ON home_daily_deals(start_at);
  END IF;
END $$;

-- ==================================================
-- 3. 确保 end_at 字段存在（如果不存在，则添加）
-- ==================================================
DO $$
BEGIN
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
    
    CREATE INDEX IF NOT EXISTS idx_home_daily_deals_end_at ON home_daily_deals(end_at);
  END IF;
END $$;

-- ==================================================
-- 4. 确保所有现有记录都有有效的 start_at
-- ==================================================
UPDATE home_daily_deals 
SET start_at = COALESCE(start_at, NOW())
WHERE start_at IS NULL;

-- ==================================================
-- 5. 确保所有现有记录都有有效的 order_index（如果为 0 且 sort 存在）
-- ==================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'home_daily_deals' 
    AND column_name = 'sort'
  ) THEN
    UPDATE home_daily_deals 
    SET order_index = sort 
    WHERE order_index = 0 AND sort IS NOT NULL;
  END IF;
END $$;

