-- Migration: Setup RLS policies for home_new_products table
-- Created: 2024-01-01
-- Description: Enables RLS on home_new_products table and creates policies for public read and admin management

-- ==================================================
-- home_new_products 表 RLS 策略
-- ==================================================
ALTER TABLE home_new_products ENABLE ROW LEVEL SECURITY;

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Public can view active new products" ON home_new_products;
DROP POLICY IF EXISTS "Admins can view all new products" ON home_new_products;
DROP POLICY IF EXISTS "Admins can insert new products" ON home_new_products;
DROP POLICY IF EXISTS "Admins can update new products" ON home_new_products;
DROP POLICY IF EXISTS "Admins can delete new products" ON home_new_products;

-- 公共用户只能查看启用的新品
CREATE POLICY "Public can view active new products"
  ON home_new_products
  FOR SELECT
  USING (is_active = true);

-- 管理员可以查看所有新品
CREATE POLICY "Admins can view all new products"
  ON home_new_products
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- 管理员可以插入新品
CREATE POLICY "Admins can insert new products"
  ON home_new_products
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- 管理员可以更新新品
CREATE POLICY "Admins can update new products"
  ON home_new_products
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- 管理员可以删除新品
CREATE POLICY "Admins can delete new products"
  ON home_new_products
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

