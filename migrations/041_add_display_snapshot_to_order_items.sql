-- Migration: Add display_snapshot column to order_items table
-- Created: 2024
-- Description: Adds display_snapshot JSONB column to order_items table to store item display information snapshot (name, image_url, specs, source_label)
-- This ensures that even if products or super_deals are deleted, historical orders can still display item information correctly

-- Add display_snapshot column if it doesn't exist
-- Check if column exists first to avoid error on re-run
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'order_items' 
    AND column_name = 'display_snapshot'
  ) THEN
    ALTER TABLE order_items 
    ADD COLUMN display_snapshot JSONB;
    
    -- Add comment for documentation
    COMMENT ON COLUMN order_items.display_snapshot IS 'Display snapshot for order item (name, image_url, specs, source_label). Stored at order creation time to ensure historical orders can display item information even if source product/deal is deleted.';
  END IF;
END $$;

