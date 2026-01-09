-- Migration: Setup RLS policies for home_daily_deals table
-- Created: 2024
-- Description: Enables RLS on home_daily_deals table and creates policies for public read and admin management

-- ==================================================
-- home_daily_deals 表 RLS 策略
-- ==================================================
ALTER TABLE home_daily_deals ENABLE ROW LEVEL SECURITY;

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Public can view active daily deals" ON home_daily_deals;
DROP POLICY IF EXISTS "Admins can view all daily deals" ON home_daily_deals;
DROP POLICY IF EXISTS "Admins can insert daily deals" ON home_daily_deals;
DROP POLICY IF EXISTS "Admins can update daily deals" ON home_daily_deals;
DROP POLICY IF EXISTS "Admins can delete daily deals" ON home_daily_deals;

-- 公共用户（匿名）只能查看启用的且在有效期内的特价商品
CREATE POLICY "Public can view active daily deals"
  ON home_daily_deals
  FOR SELECT
  TO anon, authenticated, public
  USING (
    is_active = true
    AND start_at <= NOW()
    AND (end_at IS NULL OR end_at >= NOW())
  );

-- 管理员可以查看所有特价商品
CREATE POLICY "Admins can view all daily deals"
  ON home_daily_deals
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- 管理员可以插入特价商品
CREATE POLICY "Admins can insert daily deals"
  ON home_daily_deals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- 管理员可以更新特价商品
CREATE POLICY "Admins can update daily deals"
  ON home_daily_deals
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

-- 管理员可以删除特价商品
CREATE POLICY "Admins can delete daily deals"
  ON home_daily_deals
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

