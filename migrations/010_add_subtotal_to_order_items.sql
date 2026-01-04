-- Migration: Add subtotal column to order_items table
-- Created: 2024
-- Description: Adds subtotal column to order_items table to store calculated subtotal (price_each * quantity)

-- Add subtotal column if it doesn't exist
-- Check if column exists first to avoid error on re-run
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'order_items' 
    AND column_name = 'subtotal'
  ) THEN
    ALTER TABLE order_items 
    ADD COLUMN subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0;
    
    -- Add comment for documentation
    COMMENT ON COLUMN order_items.subtotal IS 'Subtotal for this order item (price_each * quantity)';
  END IF;
END $$;

