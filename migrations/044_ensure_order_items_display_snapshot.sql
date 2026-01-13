-- Migration: Ensure order_items.display_snapshot column exists
-- Created: 2024
-- Description: Adds display_snapshot JSONB column to order_items table if it doesn't exist
-- This fixes the mismatch between RPC code (which inserts display_snapshot) and database schema
-- Part of P0 cleanup to restore order creation functionality

ALTER TABLE public.order_items
ADD COLUMN IF NOT EXISTS display_snapshot JSONB;

