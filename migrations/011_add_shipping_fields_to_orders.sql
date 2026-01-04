-- Migration: Add shipping fields to orders table
-- Created: 2024
-- Description: Adds shipping_name, shipping_phone, and shipping_address columns to orders table

-- Add shipping_name column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'orders' 
    AND column_name = 'shipping_name'
  ) THEN
    ALTER TABLE orders 
    ADD COLUMN shipping_name TEXT NOT NULL DEFAULT '';
    
    COMMENT ON COLUMN orders.shipping_name IS 'Recipient name for shipping';
  END IF;
END $$;

-- Add shipping_phone column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'orders' 
    AND column_name = 'shipping_phone'
  ) THEN
    ALTER TABLE orders 
    ADD COLUMN shipping_phone TEXT NOT NULL DEFAULT '';
    
    COMMENT ON COLUMN orders.shipping_phone IS 'Recipient phone number for shipping';
  END IF;
END $$;

-- Add shipping_address column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'orders' 
    AND column_name = 'shipping_address'
  ) THEN
    ALTER TABLE orders 
    ADD COLUMN shipping_address TEXT NOT NULL DEFAULT '';
    
    COMMENT ON COLUMN orders.shipping_address IS 'Recipient address for shipping';
  END IF;
END $$;

