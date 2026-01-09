-- Migration: Add is_admin column to profiles table if it doesn't exist
-- Created: 2024
-- Description: Adds is_admin column to profiles table for consistency with code

-- 检查并添加 is_admin 字段（如果不存在）
DO $$
BEGIN
  -- 如果 is_admin 字段不存在，则添加它
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'is_admin'
  ) THEN
    -- 添加 is_admin 字段，默认值与 admin 字段相同
    ALTER TABLE profiles ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT false;
    
    -- 将现有 admin 字段的值复制到 is_admin
    UPDATE profiles SET is_admin = admin WHERE is_admin IS NULL;
    
    -- 创建索引
    CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON profiles(is_admin);
    
    -- 添加注释
    COMMENT ON COLUMN profiles.is_admin IS 'Whether the user has admin privileges (alias for admin field)';
  END IF;
END $$;

-- 创建触发器，确保 admin 和 is_admin 字段保持同步
CREATE OR REPLACE FUNCTION sync_admin_fields()
RETURNS TRIGGER AS $$
BEGIN
  -- 如果更新了 admin 字段，同步更新 is_admin
  IF TG_OP = 'UPDATE' AND (OLD.admin IS DISTINCT FROM NEW.admin) THEN
    NEW.is_admin := NEW.admin;
  END IF;
  -- 如果更新了 is_admin 字段，同步更新 admin
  IF TG_OP = 'UPDATE' AND (OLD.is_admin IS DISTINCT FROM NEW.is_admin) THEN
    NEW.admin := NEW.is_admin;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 删除旧触发器（如果存在）
DROP TRIGGER IF EXISTS sync_admin_fields_trigger ON profiles;

-- 创建触发器
CREATE TRIGGER sync_admin_fields_trigger
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_admin_fields();


