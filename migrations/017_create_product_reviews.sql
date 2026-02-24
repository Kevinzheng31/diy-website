-- =====================================================
-- 商品评论表 product_reviews
-- 用于存储用户对商品的评价
-- =====================================================

-- 创建商品评论表
CREATE TABLE IF NOT EXISTS product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- 每个用户对每个商品只能评价一次
  UNIQUE(product_id, user_id)
);

-- 创建索引以优化查询
CREATE INDEX IF NOT EXISTS idx_product_reviews_product_id ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_user_id ON product_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_created_at ON product_reviews(created_at DESC);

-- 启用 RLS
ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;

-- RLS 策略：所有人可以读取评论
CREATE POLICY "Anyone can read reviews" ON product_reviews
  FOR SELECT
  USING (true);

-- RLS 策略：登录用户可以创建自己的评论
CREATE POLICY "Authenticated users can create their own reviews" ON product_reviews
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS 策略：用户只能更新自己的评论
CREATE POLICY "Users can update their own reviews" ON product_reviews
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS 策略：用户只能删除自己的评论
CREATE POLICY "Users can delete their own reviews" ON product_reviews
  FOR DELETE
  USING (auth.uid() = user_id);

-- 创建触发器自动更新 updated_at
CREATE OR REPLACE FUNCTION update_product_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_product_reviews_updated_at
  BEFORE UPDATE ON product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_product_reviews_updated_at();

-- 创建视图：商品评分统计（方便查询）
CREATE OR REPLACE VIEW product_review_stats AS
SELECT 
  product_id,
  COUNT(*) as review_count,
  ROUND(AVG(rating)::numeric, 1) as avg_rating,
  COUNT(*) FILTER (WHERE rating = 5) as five_star_count,
  COUNT(*) FILTER (WHERE rating = 4) as four_star_count,
  COUNT(*) FILTER (WHERE rating = 3) as three_star_count,
  COUNT(*) FILTER (WHERE rating = 2) as two_star_count,
  COUNT(*) FILTER (WHERE rating = 1) as one_star_count
FROM product_reviews
GROUP BY product_id;

-- 授权访问视图
GRANT SELECT ON product_review_stats TO anon, authenticated;
