-- Migration: Verify and fix category_id foreign key constraint
-- Created: 2024
-- Description: Ensures category_id foreign key constraint exists on products table
-- 
-- This migration is safe to run multiple times (idempotent)
-- It will only add the constraint if it doesn't already exist

-- Check if category_id column exists, if not add it
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'products' AND column_name = 'category_id'
  ) THEN
    ALTER TABLE products ADD COLUMN category_id UUID DEFAULT NULL;
    RAISE NOTICE 'Added category_id column to products table';
  END IF;
END $$;

-- Drop existing constraint if it exists (to allow recreation)
ALTER TABLE products
DROP CONSTRAINT IF EXISTS products_category_id_fkey;

-- Add foreign key constraint
ALTER TABLE products
ADD CONSTRAINT products_category_id_fkey
  FOREIGN KEY (category_id)
  REFERENCES categories(id)
  ON DELETE SET NULL
  ON UPDATE CASCADE;

-- Create index on category_id if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);

-- Add comment for documentation
COMMENT ON COLUMN products.category_id IS 'Foreign key to categories table, set to NULL on category delete';

