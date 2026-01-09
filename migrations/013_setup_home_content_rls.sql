-- Migration: Setup RLS policies for home content tables
-- Created: 2024
-- Description: Enables RLS on home content tables and creates policies for public read and admin management

-- ==================================================
-- 1. banners 表 RLS 策略
-- ==================================================
ALTER TABLE banners ENABLE ROW LEVEL SECURITY;

-- 删除现有策略（如果存在）
DROP POLICY IF EXISTS "Public can view active banners" ON banners;
DROP POLICY IF EXISTS "Admins can view all banners" ON banners;
DROP POLICY IF EXISTS "Admins can insert banners" ON banners;
DROP POLICY IF EXISTS "Admins can update banners" ON banners;
DROP POLICY IF EXISTS "Admins can delete banners" ON banners;

-- 策略1: 公开用户可以查看启用的轮播（时间范围内）
CREATE POLICY "Public can view active banners"
  ON banners
  FOR SELECT
  TO anon, authenticated, public
  USING (
    is_active = true
    AND (start_time IS NULL OR start_time <= NOW())
    AND (end_time IS NULL OR end_time >= NOW())
  );

-- 策略2: 管理员可以查看所有轮播
CREATE POLICY "Admins can view all banners"
  ON banners
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- 策略3-5: 管理员可以增删改
CREATE POLICY "Admins can insert banners"
  ON banners
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can update banners"
  ON banners
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can delete banners"
  ON banners
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- ==================================================
-- 2. featured_deals 表 RLS 策略
-- ==================================================
ALTER TABLE featured_deals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active featured deals" ON featured_deals;
DROP POLICY IF EXISTS "Admins can view all featured deals" ON featured_deals;
DROP POLICY IF EXISTS "Admins can insert featured deals" ON featured_deals;
DROP POLICY IF EXISTS "Admins can update featured deals" ON featured_deals;
DROP POLICY IF EXISTS "Admins can delete featured deals" ON featured_deals;

CREATE POLICY "Public can view active featured deals"
  ON featured_deals
  FOR SELECT
  TO anon, authenticated, public
  USING (
    is_active = true
    AND (start_time IS NULL OR start_time <= NOW())
    AND (end_time IS NULL OR end_time >= NOW())
  );

CREATE POLICY "Admins can view all featured deals"
  ON featured_deals
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can insert featured deals"
  ON featured_deals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can update featured deals"
  ON featured_deals
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can delete featured deals"
  ON featured_deals
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- ==================================================
-- 3. best_sellers 表 RLS 策略
-- ==================================================
ALTER TABLE best_sellers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view best sellers" ON best_sellers;
DROP POLICY IF EXISTS "Admins can view all best sellers" ON best_sellers;
DROP POLICY IF EXISTS "Admins can insert best sellers" ON best_sellers;
DROP POLICY IF EXISTS "Admins can update best sellers" ON best_sellers;
DROP POLICY IF EXISTS "Admins can delete best sellers" ON best_sellers;

CREATE POLICY "Public can view best sellers"
  ON best_sellers
  FOR SELECT
  TO anon, authenticated, public
  USING (true);

CREATE POLICY "Admins can view all best sellers"
  ON best_sellers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can insert best sellers"
  ON best_sellers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can update best sellers"
  ON best_sellers
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can delete best sellers"
  ON best_sellers
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- ==================================================
-- 4. new_arrivals 表 RLS 策略
-- ==================================================
ALTER TABLE new_arrivals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view new arrivals" ON new_arrivals;
DROP POLICY IF EXISTS "Admins can view all new arrivals" ON new_arrivals;
DROP POLICY IF EXISTS "Admins can insert new arrivals" ON new_arrivals;
DROP POLICY IF EXISTS "Admins can update new arrivals" ON new_arrivals;
DROP POLICY IF EXISTS "Admins can delete new arrivals" ON new_arrivals;

CREATE POLICY "Public can view new arrivals"
  ON new_arrivals
  FOR SELECT
  TO anon, authenticated, public
  USING (true);

CREATE POLICY "Admins can view all new arrivals"
  ON new_arrivals
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can insert new arrivals"
  ON new_arrivals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can update new arrivals"
  ON new_arrivals
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can delete new arrivals"
  ON new_arrivals
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- ==================================================
-- 5. build_recommendations 表 RLS 策略
-- ==================================================
ALTER TABLE build_recommendations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view build recommendations" ON build_recommendations;
DROP POLICY IF EXISTS "Admins can view all build recommendations" ON build_recommendations;
DROP POLICY IF EXISTS "Admins can insert build recommendations" ON build_recommendations;
DROP POLICY IF EXISTS "Admins can update build recommendations" ON build_recommendations;
DROP POLICY IF EXISTS "Admins can delete build recommendations" ON build_recommendations;

CREATE POLICY "Public can view build recommendations"
  ON build_recommendations
  FOR SELECT
  TO anon, authenticated, public
  USING (true);

CREATE POLICY "Admins can view all build recommendations"
  ON build_recommendations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can insert build recommendations"
  ON build_recommendations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can update build recommendations"
  ON build_recommendations
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can delete build recommendations"
  ON build_recommendations
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- ==================================================
-- 验证策略创建
-- ==================================================
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename IN ('banners', 'featured_deals', 'best_sellers', 'new_arrivals', 'build_recommendations')
ORDER BY tablename, policyname;

