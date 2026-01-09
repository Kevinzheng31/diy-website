-- Migration: Setup RLS policies for super_deal_products table
-- Created: 2024
-- Description: Sets up Row Level Security policies for super_deal_products table

-- ==================================================
-- super_deal_products 表 RLS 策略
-- ==================================================
ALTER TABLE super_deal_products ENABLE ROW LEVEL SECURITY;

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Public can view active super deal products" ON super_deal_products;
DROP POLICY IF EXISTS "Admins can view all super deal products" ON super_deal_products;
DROP POLICY IF EXISTS "Admins can insert super deal products" ON super_deal_products;
DROP POLICY IF EXISTS "Admins can update super deal products" ON super_deal_products;
DROP POLICY IF EXISTS "Admins can delete super deal products" ON super_deal_products;

-- 公共用户（匿名）可以查看启用的且有库存的超级特惠商品
-- 条件：is_active = true AND stock > 0
-- 不限制 deal_type，不限制 order_index
CREATE POLICY "Public can view active super deal products"
  ON super_deal_products
  FOR SELECT
  TO anon, authenticated, public
  USING (
    is_active = true
    AND stock > 0
  );

-- 管理员可以查看所有超级特惠商品
CREATE POLICY "Admins can view all super deal products"
  ON super_deal_products
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- 管理员可以插入超级特惠商品
CREATE POLICY "Admins can insert super deal products"
  ON super_deal_products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

-- 管理员可以更新超级特惠商品
CREATE POLICY "Admins can update super deal products"
  ON super_deal_products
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

-- 管理员可以删除超级特惠商品
CREATE POLICY "Admins can delete super deal products"
  ON super_deal_products
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.is_admin = true
    )
  );

