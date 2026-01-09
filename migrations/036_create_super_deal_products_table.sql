-- Migration: Create super_deal_products table
-- Created: 2024
-- Description: Creates independent product table for super deals, completely decoupled from products table

-- ==================================================
-- super_deal_products 表（超级特惠独立商品库）
-- ==================================================
CREATE TABLE IF NOT EXISTS super_deal_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  deal_type TEXT NOT NULL CHECK (deal_type IN ('used', 'like_new', 'new_deal')),
  description TEXT,
  cover_image TEXT,
  images JSONB DEFAULT '[]'::jsonb,
  original_price NUMERIC(10,2) NOT NULL CHECK (original_price > 0),
  deal_price NUMERIC(10,2),
  discount_percent INTEGER,
  currency TEXT DEFAULT 'USD',
  stock INTEGER DEFAULT 0 CHECK (stock >= 0),
  condition_note TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_super_deal_products_type ON super_deal_products(deal_type);
CREATE INDEX IF NOT EXISTS idx_super_deal_products_active ON super_deal_products(is_active);
CREATE INDEX IF NOT EXISTS idx_super_deal_products_order ON super_deal_products(order_index);
CREATE INDEX IF NOT EXISTS idx_super_deal_products_created ON super_deal_products(created_at DESC);

-- 添加注释
COMMENT ON TABLE super_deal_products IS '超级特惠独立商品库，与 products 表完全解耦';
COMMENT ON COLUMN super_deal_products.title IS '商品标题（独立于 products）';
COMMENT ON COLUMN super_deal_products.deal_type IS '特惠类型：used(二手), like_new(基本全新), new_deal(全新特惠)';
COMMENT ON COLUMN super_deal_products.cover_image IS '主图 URL';
COMMENT ON COLUMN super_deal_products.images IS '多图数组 JSON';
COMMENT ON COLUMN super_deal_products.original_price IS '原价（独立价格体系）';
COMMENT ON COLUMN super_deal_products.deal_price IS '特惠价（优先使用，若为空则根据 discount_percent 计算）';
COMMENT ON COLUMN super_deal_products.discount_percent IS '折扣百分比（可选，若 deal_price 为空则使用此值计算）';
COMMENT ON COLUMN super_deal_products.stock IS '库存数量';
COMMENT ON COLUMN super_deal_products.condition_note IS '成色说明（used 类型专用）';
COMMENT ON COLUMN super_deal_products.order_index IS '排序索引，数字越小越靠前';

-- 创建 updated_at 自动更新触发器
CREATE OR REPLACE FUNCTION update_super_deal_products_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_super_deal_products_updated_at
  BEFORE UPDATE ON super_deal_products
  FOR EACH ROW
  EXECUTE FUNCTION update_super_deal_products_updated_at();

