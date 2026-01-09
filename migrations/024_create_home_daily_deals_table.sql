-- Migration: Create home_daily_deals table
-- Created: 2024
-- Description: Creates table for managing daily deals on home page

-- ==================================================
-- home_daily_deals 表
-- ==================================================
CREATE TABLE IF NOT EXISTS home_daily_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sort INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_home_daily_deals_product ON home_daily_deals(product_id);
CREATE INDEX IF NOT EXISTS idx_home_daily_deals_active ON home_daily_deals(is_active);
CREATE INDEX IF NOT EXISTS idx_home_daily_deals_sort ON home_daily_deals(sort);

-- 添加注释
COMMENT ON TABLE home_daily_deals IS '首页今日特价商品管理表';
COMMENT ON COLUMN home_daily_deals.product_id IS '关联的商品ID';
COMMENT ON COLUMN home_daily_deals.sort IS '排序索引，数字越小越靠前';
COMMENT ON COLUMN home_daily_deals.is_active IS '是否启用';


