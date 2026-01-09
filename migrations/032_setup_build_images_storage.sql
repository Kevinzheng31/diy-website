-- Migration: Setup build-images storage bucket RLS policies
-- Created: 2024
-- Description: Sets up RLS policies for build-images storage bucket
-- WARNING: This script is idempotent and safe to run multiple times

-- ==================================================
-- 重要说明
-- ==================================================
-- 1. Storage Bucket 创建：
--    - 代码中已实现自动创建（app/api/admin/upload/route.ts）
--    - 如果手动创建，请通过 Supabase Dashboard 或 API
--    - Bucket 配置：
--      * 名称：build-images
--      * public: true
--      * file_size_limit: 5242880 (5MB)
--      * allowed_mime_types: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
--
-- 2. Storage RLS 策略：
--    - Supabase Storage 的 RLS 策略需要通过 Dashboard 或 API 配置
--    - 本脚本提供 SQL 策略示例（如果支持）
--    - 推荐通过 Dashboard 配置：Storage → Policies → build-images
-- ==================================================

-- ==================================================
-- Storage RLS 策略配置（SQL 方式，如果支持）
-- ==================================================
-- 注意：Supabase Storage 的 RLS 策略可能需要通过 Dashboard 配置
-- 如果 SQL 方式不支持，请参考下面的 Dashboard 配置说明

-- 删除旧策略（如果存在，确保幂等性）
DROP POLICY IF EXISTS "Admins can upload to build-images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete from build-images" ON storage.objects;
DROP POLICY IF EXISTS "Public can read build-images" ON storage.objects;

-- 策略 1: 管理员可以上传文件到 build-images
CREATE POLICY "Admins can upload to build-images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'build-images'
  AND EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.is_admin = true
  )
);

-- 策略 2: 管理员可以删除文件从 build-images
CREATE POLICY "Admins can delete from build-images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'build-images'
  AND EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.is_admin = true
  )
);

-- 策略 3: 所有人（包括匿名用户）可以读取 build-images 中的文件
-- 注意：如果 bucket 是 public 的，这个策略可能不需要
CREATE POLICY "Public can read build-images"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'build-images'
);

-- ==================================================
-- Dashboard 配置方式（推荐）
-- ==================================================
-- 如果 SQL 策略不生效，请通过 Supabase Dashboard 配置：
--
-- 1. 进入 Supabase Dashboard
-- 2. 选择 Storage → Policies
-- 3. 选择 build-images bucket
-- 4. 创建以下策略：
--
-- 【策略 1: 管理员上传】
-- Policy name: Admins can upload to build-images
-- Allowed operation: INSERT
-- Target roles: authenticated
-- USING expression: (bucket_id = 'build-images')
-- WITH CHECK expression: 
--   (bucket_id = 'build-images' AND EXISTS (
--     SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
--   ))
--
-- 【策略 2: 管理员删除】
-- Policy name: Admins can delete from build-images
-- Allowed operation: DELETE
-- Target roles: authenticated
-- USING expression:
--   (bucket_id = 'build-images' AND EXISTS (
--     SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
--   ))
--
-- 【策略 3: 公开读取】
-- Policy name: Public can read build-images
-- Allowed operation: SELECT
-- Target roles: public
-- USING expression: (bucket_id = 'build-images')
--
-- ==================================================
-- 验证策略
-- ==================================================
-- 执行以下查询来验证策略是否正确创建：
-- 
-- SELECT 
--   policyname,
--   cmd,
--   roles,
--   qual,
--   with_check
-- FROM pg_policies
-- WHERE schemaname = 'storage'
--   AND tablename = 'objects'
--   AND policyname LIKE '%build-images%';
-- ==================================================

