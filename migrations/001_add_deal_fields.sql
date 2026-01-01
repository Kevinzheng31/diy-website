-- Migration: Add deal-related fields to products table
-- Created: 2024
-- Description: Adds is_deal, condition, and condition_note fields for the deals feature

-- Add is_deal column (boolean, default false)
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS is_deal BOOLEAN NOT NULL DEFAULT false;

-- Add condition column (text, default 'new')
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS condition TEXT NOT NULL DEFAULT 'new';

-- Add constraint to condition column (only allow valid values)
ALTER TABLE products 
DROP CONSTRAINT IF EXISTS products_condition_check;

ALTER TABLE products 
ADD CONSTRAINT products_condition_check 
CHECK (condition IN ('used', 'like_new', 'new'));

-- Add condition_note column (text, nullable)
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS condition_note TEXT NULL;

-- Add comment for documentation
COMMENT ON COLUMN products.is_deal IS 'Whether this product is a special deal';
COMMENT ON COLUMN products.condition IS 'Product condition: used, like_new, or new';
COMMENT ON COLUMN products.condition_note IS 'Optional note about product condition';

