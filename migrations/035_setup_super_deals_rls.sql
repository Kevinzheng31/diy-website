-- Migration: Setup RLS policies for super_deals table
-- Created: 2024
-- Description: Sets up Row Level Security policies for super_deals table

-- ==================================================
-- super_deals 表 RLS 策略
-- ==================================================
ALTER TABLE super_deals ENABLE ROW LEVEL SECURITY;

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Public can view active super deals" ON super_deals;
DROP POLICY IF EXISTS "Admins can view all super deals" ON super_deals;
DROP POLICY IF EXISTS "Admins can insert super deals" ON super_deals;
DROP POLICY IF EXISTS "Admins can update super deals" ON super_deals;
DROP POLICY IF EXISTS "Admins can delete super deals" ON super_deals;

-- 公共用户（匿名）只能查看启用的超级特惠
CREATE POLICY "Public can view active super deals"
  ON super_deals
  FOR SELECT
  TO anon, authenticated, public
  USING (is_active = true);

-- 管理员可以查看所有超级特惠
CREATE POLICY "Admins can view all super deals"
  ON super_deals
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- 管理员可以插入超级特惠
CREATE POLICY "Admins can insert super deals"
  ON super_deals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- 管理员可以更新超级特惠
CREATE POLICY "Admins can update super deals"
  ON super_deals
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

-- 管理员可以删除超级特惠
CREATE POLICY "Admins can delete super deals"
  ON super_deals
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

