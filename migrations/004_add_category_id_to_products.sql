-- Migration: Add category_id foreign key to products table
-- Created: 2024
-- Description: Adds category_id column to products table with foreign key constraint to categories table

-- Add category_id column (nullable, default NULL)
ALTER TABLE products
ADD COLUMN IF NOT EXISTS category_id UUID DEFAULT NULL;

-- Add foreign key constraint
ALTER TABLE products
DROP CONSTRAINT IF EXISTS products_category_id_fkey;

ALTER TABLE products
ADD CONSTRAINT products_category_id_fkey
  FOREIGN KEY (category_id)
  REFERENCES categories(id)
  ON DELETE SET NULL
  ON UPDATE CASCADE;

-- Create index on category_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);

-- Add comment for documentation
COMMENT ON COLUMN products.category_id IS 'Foreign key to categories table, set to NULL on category delete';

