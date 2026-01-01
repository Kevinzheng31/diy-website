# Database Migrations

This directory contains SQL migration files for the Supabase database.

## Usage

1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy and paste the SQL content from the migration file
4. Execute the SQL

## Migration Files

### 001_add_deal_fields.sql
Adds the following fields to the `products` table:
- `is_deal` (BOOLEAN, default: false) - Whether the product is a special deal
- `condition` (TEXT, default: 'new') - Product condition: 'used', 'like_new', or 'new'
- `condition_note` (TEXT, nullable) - Optional note about product condition

**Important:** This migration is required for the deals feature to work properly.

