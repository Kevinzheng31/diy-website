-- Migration: Create home content management tables
-- Created: 2024
-- Description: Creates tables for managing home page content (banners, featured deals, best sellers, new arrivals, build recommendations)

-- ==================================================
-- 1. 首页轮播 banners 表
-- ==================================================
CREATE TABLE IF NOT EXISTS banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  image_url TEXT NOT NULL,
  link_url TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_banners_order ON banners(order_index);
CREATE INDEX IF NOT EXISTS idx_banners_active ON banners(is_active);
CREATE INDEX IF NOT EXISTS idx_banners_time_range ON banners(start_time, end_time);

-- 添加注释
COMMENT ON TABLE banners IS '首页轮播横幅管理表';
COMMENT ON COLUMN banners.order_index IS '排序索引，数字越小越靠前';
COMMENT ON COLUMN banners.is_active IS '是否启用';
COMMENT ON COLUMN banners.start_time IS '开始时间（可选，用于定时上线）';
COMMENT ON COLUMN banners.end_time IS '结束时间（可选，用于定时下线）';

-- ==================================================
-- 2. 今日特价 featured_deals 表
-- ==================================================
CREATE TABLE IF NOT EXISTS featured_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  discount_percent INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_featured_deals_product ON featured_deals(product_id);
CREATE INDEX IF NOT EXISTS idx_featured_deals_active ON featured_deals(is_active);
CREATE INDEX IF NOT EXISTS idx_featured_deals_order ON featured_deals(order_index);
CREATE INDEX IF NOT EXISTS idx_featured_deals_time_range ON featured_deals(start_time, end_time);

-- 添加注释
COMMENT ON TABLE featured_deals IS '今日特价商品管理表';
COMMENT ON COLUMN featured_deals.discount_percent IS '折扣百分比（可选）';
COMMENT ON COLUMN featured_deals.order_index IS '排序索引，数字越小越靠前';

-- ==================================================
-- 3. 热销榜 best_sellers 表
-- ==================================================
CREATE TABLE IF NOT EXISTS best_sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- 确保每个商品在热销榜中只出现一次
  UNIQUE(product_id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_best_sellers_product ON best_sellers(product_id);
CREATE INDEX IF NOT EXISTS idx_best_sellers_rank ON best_sellers(rank);

-- 添加注释
COMMENT ON TABLE best_sellers IS '热销排行榜管理表';
COMMENT ON COLUMN best_sellers.rank IS '排名，数字越小越靠前';

-- ==================================================
-- 4. 新品上市 new_arrivals 表
-- ==================================================
CREATE TABLE IF NOT EXISTS new_arrivals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  publish_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_new_arrivals_product ON new_arrivals(product_id);
CREATE INDEX IF NOT EXISTS idx_new_arrivals_order ON new_arrivals(order_index);
CREATE INDEX IF NOT EXISTS idx_new_arrivals_publish_time ON new_arrivals(publish_time);

-- 添加注释
COMMENT ON TABLE new_arrivals IS '新品上市管理表';
COMMENT ON COLUMN new_arrivals.publish_time IS '发布时间';
COMMENT ON COLUMN new_arrivals.order_index IS '排序索引，数字越小越靠前';

-- ==================================================
-- 5. 装机配置 build_recommendations 表
-- ==================================================
CREATE TABLE IF NOT EXISTS build_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  price DECIMAL(10, 2),
  description TEXT,
  product_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_build_recommendations_order ON build_recommendations(order_index);
-- 为 JSONB 字段创建 GIN 索引以支持查询
CREATE INDEX IF NOT EXISTS idx_build_recommendations_product_ids ON build_recommendations USING GIN (product_ids);

-- 添加注释
COMMENT ON TABLE build_recommendations IS '装机配置推荐管理表';
COMMENT ON COLUMN build_recommendations.product_ids IS '产品ID数组（JSON格式）';
COMMENT ON COLUMN build_recommendations.order_index IS '排序索引，数字越小越靠前';

-- ==================================================
-- 创建更新时间触发器函数
-- ==================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为所有表添加更新时间触发器
CREATE TRIGGER update_banners_updated_at BEFORE UPDATE ON banners
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_featured_deals_updated_at BEFORE UPDATE ON featured_deals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_best_sellers_updated_at BEFORE UPDATE ON best_sellers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_new_arrivals_updated_at BEFORE UPDATE ON new_arrivals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_build_recommendations_updated_at BEFORE UPDATE ON build_recommendations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==================================================
-- 验证表创建
-- ==================================================
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('banners', 'featured_deals', 'best_sellers', 'new_arrivals', 'build_recommendations')
ORDER BY table_name, ordinal_position;

