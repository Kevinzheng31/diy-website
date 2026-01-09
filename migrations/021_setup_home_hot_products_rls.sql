-- Migration: Setup RLS policies for home_hot_products table
-- Created: 2024-01-01
-- Description: Enables RLS on home_hot_products table and creates policies for public read and admin management

-- ==================================================
-- home_hot_products 表 RLS 策略
-- ==================================================
ALTER TABLE home_hot_products ENABLE ROW LEVEL SECURITY;

-- 删除现有策略（如果存在）
DROP POLICY IF EXISTS "Public can view active hot products" ON home_hot_products;
DROP POLICY IF EXISTS "Admins can view all hot products" ON home_hot_products;
DROP POLICY IF EXISTS "Admins can insert hot products" ON home_hot_products;
DROP POLICY IF EXISTS "Admins can update hot products" ON home_hot_products;
DROP POLICY IF EXISTS "Admins can delete hot products" ON home_hot_products;

-- 策略1: 公开用户可以查看启用的热销产品
CREATE POLICY "Public can view active hot products"
  ON home_hot_products
  FOR SELECT
  TO anon, authenticated, public
  USING (is_active = true);

-- 策略2: 管理员可以查看所有热销产品
CREATE POLICY "Admins can view all hot products"
  ON home_hot_products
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
CREATE POLICY "Admins can insert hot products"
  ON home_hot_products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

CREATE POLICY "Admins can update hot products"
  ON home_hot_products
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

CREATE POLICY "Admins can delete hot products"
  ON home_hot_products
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

