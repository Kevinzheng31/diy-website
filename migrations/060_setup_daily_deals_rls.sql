-- Migration: Setup RLS policies for daily_deals table
-- Created: 2025-01-26
-- Description: 为 daily_deals 表设置 RLS 策略

-- ==================================================
-- daily_deals 表 RLS 策略
-- ==================================================

-- 启用 RLS
ALTER TABLE daily_deals ENABLE ROW LEVEL SECURITY;

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Public can view active daily deals" ON daily_deals;
DROP POLICY IF EXISTS "Admins can view all daily deals" ON daily_deals;
DROP POLICY IF EXISTS "Admins can insert daily deals" ON daily_deals;
DROP POLICY IF EXISTS "Admins can update daily deals" ON daily_deals;
DROP POLICY IF EXISTS "Admins can delete daily deals" ON daily_deals;

-- 策略 1: 所有人可以查看当前有效的特价
CREATE POLICY "Public can view active daily deals"
  ON daily_deals
  FOR SELECT
  TO public
  USING (
    is_active = true
    AND start_at <= NOW()
    AND (end_at IS NULL OR end_at >= NOW())
  );

-- 策略 2: 管理员可以查看所有特价（包括未启用和过期的）
CREATE POLICY "Admins can view all daily deals"
  ON daily_deals
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- 策略 3: 管理员可以创建特价
CREATE POLICY "Admins can insert daily deals"
  ON daily_deals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- 策略 4: 管理员可以更新特价
CREATE POLICY "Admins can update daily deals"
  ON daily_deals
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- 策略 5: 管理员可以删除特价
CREATE POLICY "Admins can delete daily deals"
  ON daily_deals
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );
