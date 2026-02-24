-- Migration: Create daily_deals table (独立特价表，不依赖 products.price)
-- Created: 2025-01-26
-- Description: 创建独立的今日特价表，包含快照价格字段，不依赖 products 表的 price 字段

-- ==================================================
-- daily_deals 表
-- ==================================================
CREATE TABLE IF NOT EXISTS daily_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  
  -- 价格快照（独立存储，不依赖 products.price）
  original_price DECIMAL(10, 2) NOT NULL,
  deal_price DECIMAL(10, 2) NOT NULL,
  discount_percent DECIMAL(5, 2) NOT NULL, -- 折扣百分比，如 25.50 表示 25.5%
  saved_amount DECIMAL(10, 2) NOT NULL,   -- 节省金额
  
  -- 排序与状态
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  
  -- 时间范围
  start_at TIMESTAMP WITH TIME ZONE NOT NULL,
  end_at TIMESTAMP WITH TIME ZONE, -- NULL 表示长期有效
  
  -- 时间戳
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_daily_deals_product ON daily_deals(product_id);
CREATE INDEX IF NOT EXISTS idx_daily_deals_active ON daily_deals(is_active);
CREATE INDEX IF NOT EXISTS idx_daily_deals_sort_order ON daily_deals(sort_order);
CREATE INDEX IF NOT EXISTS idx_daily_deals_start_at ON daily_deals(start_at);
CREATE INDEX IF NOT EXISTS idx_daily_deals_end_at ON daily_deals(end_at);
CREATE INDEX IF NOT EXISTS idx_daily_deals_time_range ON daily_deals(start_at, end_at);

-- 添加注释
COMMENT ON TABLE daily_deals IS '今日特价表（独立价格快照，不依赖 products.price）';
COMMENT ON COLUMN daily_deals.product_id IS '关联的商品ID';
COMMENT ON COLUMN daily_deals.original_price IS '原价快照（创建时的商品原价）';
COMMENT ON COLUMN daily_deals.deal_price IS '特价价格';
COMMENT ON COLUMN daily_deals.discount_percent IS '折扣百分比（如 25.50 表示 25.5%）';
COMMENT ON COLUMN daily_deals.saved_amount IS '节省金额（original_price - deal_price）';
COMMENT ON COLUMN daily_deals.sort_order IS '排序索引，数字越小越靠前';
COMMENT ON COLUMN daily_deals.is_active IS '是否启用';
COMMENT ON COLUMN daily_deals.start_at IS '特价开始时间';
COMMENT ON COLUMN daily_deals.end_at IS '特价结束时间（NULL 表示长期有效）';

-- 添加约束：确保 deal_price < original_price
ALTER TABLE daily_deals ADD CONSTRAINT check_deal_price_less_than_original 
  CHECK (deal_price <= original_price);

-- 添加约束：确保 discount_percent >= 0 且 <= 100
ALTER TABLE daily_deals ADD CONSTRAINT check_discount_percent_range 
  CHECK (discount_percent >= 0 AND discount_percent <= 100);

-- 添加约束：确保 saved_amount >= 0
ALTER TABLE daily_deals ADD CONSTRAINT check_saved_amount_positive 
  CHECK (saved_amount >= 0);

-- 添加约束：确保 start_at <= end_at（如果 end_at 不为 NULL）
ALTER TABLE daily_deals ADD CONSTRAINT check_time_range 
  CHECK (end_at IS NULL OR end_at >= start_at);

-- 创建 updated_at 自动更新触发器
CREATE OR REPLACE FUNCTION update_daily_deals_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_daily_deals_updated_at
  BEFORE UPDATE ON daily_deals
  FOR EACH ROW
  EXECUTE FUNCTION update_daily_deals_updated_at();
