-- Migration: 创建所有 Storage Buckets 的 RLS 策略
-- Created: 2024-01-01
-- Description: 为 banner-images, category-images, product-images buckets 创建 RLS 策略
--
-- 注意：
-- 1. Buckets 本身需要在 Supabase Dashboard 中手动创建
-- 2. 此 SQL 仅用于创建 RLS 策略
-- 3. 如果 bucket 不存在，策略创建不会报错，但策略不会生效

-- ==================================================
-- banner-images bucket 策略
-- ==================================================

-- 策略 1：公共读取
CREATE POLICY IF NOT EXISTS "Public Access for banner-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'banner-images');

-- 策略 2：认证用户上传
CREATE POLICY IF NOT EXISTS "Authenticated users can upload banner-images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'banner-images' 
  AND auth.role() = 'authenticated'
);

-- 策略 3：认证用户更新
CREATE POLICY IF NOT EXISTS "Authenticated users can update banner-images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'banner-images' 
  AND auth.role() = 'authenticated'
);

-- 策略 4：认证用户删除
CREATE POLICY IF NOT EXISTS "Authenticated users can delete banner-images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'banner-images' 
  AND auth.role() = 'authenticated'
);

-- ==================================================
-- category-images bucket 策略
-- ==================================================

-- 策略 1：公共读取
CREATE POLICY IF NOT EXISTS "Public Access for category-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'category-images');

-- 策略 2：认证用户上传
CREATE POLICY IF NOT EXISTS "Authenticated users can upload category-images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'category-images' 
  AND auth.role() = 'authenticated'
);

-- 策略 3：认证用户更新
CREATE POLICY IF NOT EXISTS "Authenticated users can update category-images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'category-images' 
  AND auth.role() = 'authenticated'
);

-- 策略 4：认证用户删除
CREATE POLICY IF NOT EXISTS "Authenticated users can delete category-images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'category-images' 
  AND auth.role() = 'authenticated'
);

-- ==================================================
-- product-images bucket 策略
-- ==================================================

-- 策略 1：公共读取
CREATE POLICY IF NOT EXISTS "Public Access for product-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- 策略 2：认证用户上传
CREATE POLICY IF NOT EXISTS "Authenticated users can upload product-images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'product-images' 
  AND auth.role() = 'authenticated'
);

-- 策略 3：认证用户更新
CREATE POLICY IF NOT EXISTS "Authenticated users can update product-images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'product-images' 
  AND auth.role() = 'authenticated'
);

-- 策略 4：认证用户删除
CREATE POLICY IF NOT EXISTS "Authenticated users can delete product-images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'product-images' 
  AND auth.role() = 'authenticated'
);

-- ==================================================
-- 验证查询（可选）
-- ==================================================
-- 查看所有 storage.objects 的策略
-- SELECT * FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects';

