-- Migration: Create super_deals table
-- Created: 2024
-- Description: Creates table for managing super deals with three categories (used, like_new, new_deal)
-- 
-- ⚠️ DEPRECATED: 此表已废弃，请使用 super_deal_products 表
-- 超级特惠已改为独立商品库，不再依赖 products 表
-- 此表保留仅为向后兼容，新功能请使用 super_deal_products

-- ==================================================
-- super_deals 表
-- ==================================================
CREATE TABLE IF NOT EXISTS super_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  deal_type TEXT NOT NULL CHECK (deal_type IN ('used', 'like_new', 'new_deal')),
  discount_percent INTEGER,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_super_deals_product ON super_deals(product_id);
CREATE INDEX IF NOT EXISTS idx_super_deals_type ON super_deals(deal_type);
CREATE INDEX IF NOT EXISTS idx_super_deals_active ON super_deals(is_active);
CREATE INDEX IF NOT EXISTS idx_super_deals_order ON super_deals(order_index);

-- 唯一约束：确保一个商品只能属于一个分类
CREATE UNIQUE INDEX IF NOT EXISTS idx_super_deals_product_unique ON super_deals(product_id);

-- 添加注释
COMMENT ON TABLE super_deals IS '超级特惠商品管理表';
COMMENT ON COLUMN super_deals.product_id IS '关联的商品ID';
COMMENT ON COLUMN super_deals.deal_type IS '特惠类型：used(二手), like_new(基本全新), new_deal(全新特惠)';
COMMENT ON COLUMN super_deals.discount_percent IS '折扣百分比';
COMMENT ON COLUMN super_deals.order_index IS '排序索引，数字越小越靠前';
COMMENT ON COLUMN super_deals.is_active IS '是否启用';

