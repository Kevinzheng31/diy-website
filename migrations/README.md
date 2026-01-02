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

### 002_create_products_table.sql
Creates the `products` table with all required fields for admin product management.

### 003_insert_categories.sql
Inserts 13 basic categories into the `categories` table:
1. 主板
2. CPU
3. 显卡
4. 内存条
5. 储存
6. 散热器
7. 电源
8. 机箱
9. 机箱风扇
10. 入门级整机配置
11. 主流级整机配置
12. 高端级整机配置
13. 旗舰级整机配置

**Important:** Run this migration after creating the `categories` table.

### 004_add_category_id_to_products.sql
Adds `category_id` column to the `products` table with a foreign key constraint to the `categories` table:
- `category_id` (UUID, nullable, default: NULL) - Foreign key to categories table
- Foreign key constraint: `products_category_id_fkey` with `ON DELETE SET NULL` and `ON UPDATE CASCADE`
- Creates index on `category_id` for faster lookups

**Important:** This migration requires the `categories` table to exist first.

