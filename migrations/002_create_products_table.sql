-- Migration: Create products table for admin management
-- Created: 2024
-- Description: Creates products table with all required fields for admin product management

-- Create products table if it doesn't exist
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  price_original NUMERIC(10, 2),
  price_current NUMERIC(10, 2),
  stock INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden')),
  image_url TEXT,
  specs JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on category for faster filtering
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- Create index on status for faster filtering
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

-- Create index on created_at for faster sorting
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);

-- Create function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE products IS 'Products table for admin management';
COMMENT ON COLUMN products.id IS 'Primary key, UUID';
COMMENT ON COLUMN products.name IS 'Product name';
COMMENT ON COLUMN products.description IS 'Product description';
COMMENT ON COLUMN products.category IS 'Product category';
COMMENT ON COLUMN products.price_original IS 'Original price';
COMMENT ON COLUMN products.price_current IS 'Current price';
COMMENT ON COLUMN products.stock IS 'Stock quantity';
COMMENT ON COLUMN products.status IS 'Product status: active or hidden';
COMMENT ON COLUMN products.image_url IS 'Product image URL';
COMMENT ON COLUMN products.specs IS 'Product specifications in JSON format';
COMMENT ON COLUMN products.created_at IS 'Creation timestamp';
COMMENT ON COLUMN products.updated_at IS 'Last update timestamp, auto-updated by trigger';

