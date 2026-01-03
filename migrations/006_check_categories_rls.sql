-- Migration: Check and ensure categories table RLS allows SELECT
-- Created: 2024
-- Description: Ensures categories table has proper RLS policies for SELECT operations
-- 
-- This migration checks if RLS is enabled and creates/updates policies if needed
-- Run this if you're seeing "未分类" even though category_id is set correctly

-- Check if RLS is enabled on categories table
DO $$
BEGIN
  -- Check if RLS is enabled
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'categories'
  ) THEN
    RAISE NOTICE 'categories table does not exist. Please create it first.';
    RETURN;
  END IF;

  -- Enable RLS if not already enabled
  ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

  -- Drop existing policy if it exists (to allow recreation)
  DROP POLICY IF EXISTS "允许匿名用户读取 categories" ON categories;
  DROP POLICY IF EXISTS "Allow anonymous read categories" ON categories;
  DROP POLICY IF EXISTS "Allow public read categories" ON categories;

  -- Create policy to allow anonymous/public SELECT
  CREATE POLICY "允许匿名用户读取 categories"
    ON categories
    FOR SELECT
    TO anon, authenticated, public
    USING (true);

  RAISE NOTICE 'RLS policy created/updated for categories table';
END $$;

-- Verify the policy exists
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'categories';

-- Test query to verify access
SELECT COUNT(*) as category_count FROM categories;

