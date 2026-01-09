-- Migration: Create home_new_products table
-- Created: 2024-01-01
-- Description: Creates table for managing new products on the homepage

-- ==================================================
-- 创建 home_new_products 表
-- ==================================================
CREATE TABLE IF NOT EXISTS home_new_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- 确保同一商品只出现一次
  UNIQUE(product_id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_home_new_products_product_id ON home_new_products(product_id);
CREATE INDEX IF NOT EXISTS idx_home_new_products_order_index ON home_new_products(order_index);
CREATE INDEX IF NOT EXISTS idx_home_new_products_product_order ON home_new_products(product_id, order_index);
CREATE INDEX IF NOT EXISTS idx_home_new_products_active ON home_new_products(is_active);

-- 添加注释
COMMENT ON TABLE home_new_products IS '首页新品上市管理表';
COMMENT ON COLUMN home_new_products.product_id IS '商品ID（外键，关联products表）';
COMMENT ON COLUMN home_new_products.order_index IS '排序索引，数字越小越靠前';
COMMENT ON COLUMN home_new_products.is_active IS '是否启用';
COMMENT ON COLUMN home_new_products.created_at IS '创建时间';

-- 创建更新时间触发器函数（如果不存在）
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器（注意：home_new_products 表没有 updated_at 字段，但保留函数定义以便其他表使用）

