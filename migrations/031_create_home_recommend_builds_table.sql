-- Migration: Create home_recommend_builds table
-- Created: 2024
-- Description: Creates table for managing build recommendations on home page
-- WARNING: This script is idempotent and safe to run multiple times

-- ==================================================
-- home_recommend_builds 表
-- ==================================================
-- 用于管理首页装机推荐模块
-- 未来扩展：支持绑定多个商品（CPU、显卡、主板等）
-- ==================================================

CREATE TABLE IF NOT EXISTS home_recommend_builds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  cover_image TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_home_recommend_builds_order_index ON home_recommend_builds(order_index);
CREATE INDEX IF NOT EXISTS idx_home_recommend_builds_active ON home_recommend_builds(is_active);
CREATE INDEX IF NOT EXISTS idx_home_recommend_builds_created_at ON home_recommend_builds(created_at DESC);

-- 添加注释
COMMENT ON TABLE home_recommend_builds IS '首页装机推荐管理表';
COMMENT ON COLUMN home_recommend_builds.id IS '主键，UUID';
COMMENT ON COLUMN home_recommend_builds.title IS '推荐标题，如：入门级办公配置';
COMMENT ON COLUMN home_recommend_builds.description IS '简短说明';
COMMENT ON COLUMN home_recommend_builds.cover_image IS '展示图片URL';
COMMENT ON COLUMN home_recommend_builds.order_index IS '排序索引，数字越小越靠前';
COMMENT ON COLUMN home_recommend_builds.is_active IS '是否启用';
COMMENT ON COLUMN home_recommend_builds.created_at IS '创建时间';
COMMENT ON COLUMN home_recommend_builds.updated_at IS '更新时间';

-- 创建自动更新 updated_at 的触发器函数（如果不存在）
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器（如果不存在）
DROP TRIGGER IF EXISTS update_home_recommend_builds_updated_at ON home_recommend_builds;
CREATE TRIGGER update_home_recommend_builds_updated_at
  BEFORE UPDATE ON home_recommend_builds
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ==================================================
-- 未来扩展预留字段（注释说明，暂不创建）
-- ==================================================
-- 未来可能需要添加的字段：
-- - product_ids JSONB[] - 绑定的商品ID数组（CPU、显卡、主板等）
-- - total_price NUMERIC(10, 2) - 推荐配置总价
-- - click_count INTEGER DEFAULT 0 - 点击量统计
-- - category TEXT - 推荐分类（办公、游戏、设计等）
-- ==================================================

