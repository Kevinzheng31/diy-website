-- Migration: Create home_hot_products table
-- Created: 2024-01-01
-- Description: Creates table for managing hot products on the homepage

-- ==================================================
-- 创建 home_hot_products 表
-- ==================================================
CREATE TABLE IF NOT EXISTS home_hot_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- 确保同一商品只出现一次
  UNIQUE(product_id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_home_hot_products_product_id ON home_hot_products(product_id);
CREATE INDEX IF NOT EXISTS idx_home_hot_products_order_index ON home_hot_products(order_index);
CREATE INDEX IF NOT EXISTS idx_home_hot_products_product_order ON home_hot_products(product_id, order_index);
CREATE INDEX IF NOT EXISTS idx_home_hot_products_active ON home_hot_products(is_active);

-- 添加注释
COMMENT ON TABLE home_hot_products IS '首页热销产品管理表';
COMMENT ON COLUMN home_hot_products.product_id IS '商品ID（外键，关联products表）';
COMMENT ON COLUMN home_hot_products.order_index IS '排序索引，数字越小越靠前';
COMMENT ON COLUMN home_hot_products.is_active IS '是否启用';
COMMENT ON COLUMN home_hot_products.created_at IS '创建时间';
COMMENT ON COLUMN home_hot_products.updated_at IS '更新时间';

-- 创建更新时间触发器函数（如果不存在）
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器
DROP TRIGGER IF EXISTS update_home_hot_products_updated_at ON home_hot_products;
CREATE TRIGGER update_home_hot_products_updated_at
    BEFORE UPDATE ON home_hot_products
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

