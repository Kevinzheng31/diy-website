-- ==================================================
-- 首页三个模块数据库事实校验 SQL
-- ==================================================
-- 使用方法：在 Supabase SQL Editor 中执行
-- ==================================================

-- ==================================================
-- 【任务 3｜数据库事实校验】
-- ==================================================

-- 1. 检查 home_hot_products 表
SELECT 
  'home_hot_products' AS table_name,
  COUNT(*) AS total_records,
  COUNT(*) FILTER (WHERE is_active = true) AS active_records,
  COUNT(*) FILTER (WHERE is_active = false) AS inactive_records,
  COUNT(*) FILTER (WHERE product_id IS NULL) AS null_product_id
FROM home_hot_products;

-- 查看所有记录详情
SELECT 
  id,
  product_id,
  order_index,
  is_active,
  created_at
FROM home_hot_products
ORDER BY created_at DESC
LIMIT 20;

-- 检查关联的 products 状态
SELECT 
  hhp.id AS home_record_id,
  hhp.product_id,
  hhp.is_active AS home_is_active,
  p.id AS product_exists,
  p.status AS product_status,
  p.stock AS product_stock
FROM home_hot_products hhp
LEFT JOIN products p ON hhp.product_id = p.id
ORDER BY hhp.created_at DESC
LIMIT 20;

-- 统计：is_active=true 且 product.status='on_shelf' 的记录数
SELECT 
  COUNT(*) AS valid_hot_products_count
FROM home_hot_products hhp
INNER JOIN products p ON hhp.product_id = p.id
WHERE hhp.is_active = true
  AND p.status = 'on_shelf';

-- ==================================================

-- 2. 检查 home_new_products 表
SELECT 
  'home_new_products' AS table_name,
  COUNT(*) AS total_records,
  COUNT(*) FILTER (WHERE is_active = true) AS active_records,
  COUNT(*) FILTER (WHERE is_active = false) AS inactive_records,
  COUNT(*) FILTER (WHERE product_id IS NULL) AS null_product_id
FROM home_new_products;

-- 查看所有记录详情
SELECT 
  id,
  product_id,
  order_index,
  is_active,
  created_at
FROM home_new_products
ORDER BY created_at DESC
LIMIT 20;

-- 检查关联的 products 状态
SELECT 
  hnp.id AS home_record_id,
  hnp.product_id,
  hnp.is_active AS home_is_active,
  p.id AS product_exists,
  p.status AS product_status,
  p.stock AS product_stock
FROM home_new_products hnp
LEFT JOIN products p ON hnp.product_id = p.id
ORDER BY hnp.created_at DESC
LIMIT 20;

-- 统计：is_active=true 且 product.status='on_shelf' 的记录数
SELECT 
  COUNT(*) AS valid_new_products_count
FROM home_new_products hnp
INNER JOIN products p ON hnp.product_id = p.id
WHERE hnp.is_active = true
  AND p.status = 'on_shelf';

-- ==================================================

-- 3. 检查 home_daily_deals 表
SELECT 
  'home_daily_deals' AS table_name,
  COUNT(*) AS total_records,
  COUNT(*) FILTER (WHERE is_active = true) AS active_records,
  COUNT(*) FILTER (WHERE is_active = false) AS inactive_records,
  COUNT(*) FILTER (WHERE product_id IS NULL) AS null_product_id,
  COUNT(*) FILTER (WHERE start_at IS NULL) AS null_start_at,
  COUNT(*) FILTER (WHERE end_at IS NULL) AS null_end_at
FROM home_daily_deals;

-- 查看所有记录详情
SELECT 
  id,
  product_id,
  order_index,
  sort,
  is_active,
  start_at,
  end_at,
  created_at
FROM home_daily_deals
ORDER BY created_at DESC
LIMIT 20;

-- 检查关联的 products 状态
SELECT 
  hdd.id AS home_record_id,
  hdd.product_id,
  hdd.is_active AS home_is_active,
  hdd.start_at,
  hdd.end_at,
  p.id AS product_exists,
  p.status AS product_status,
  p.stock AS product_stock
FROM home_daily_deals hdd
LEFT JOIN products p ON hdd.product_id = p.id
ORDER BY hdd.created_at DESC
LIMIT 20;

-- 统计：符合 API 查询条件的记录数
-- 条件：is_active=true AND start_at <= NOW() AND (end_at IS NULL OR end_at >= NOW()) AND product.status='on_shelf'
SELECT 
  COUNT(*) AS valid_daily_deals_count
FROM home_daily_deals hdd
INNER JOIN products p ON hdd.product_id = p.id
WHERE hdd.is_active = true
  AND (hdd.start_at IS NULL OR hdd.start_at <= NOW())
  AND (hdd.end_at IS NULL OR hdd.end_at >= NOW())
  AND p.status = 'on_shelf';

-- ==================================================
-- 【汇总报告】
-- ==================================================
-- 检查所有表是否有数据
SELECT 
  'home_hot_products' AS table_name,
  COUNT(*) AS total_count,
  COUNT(*) FILTER (WHERE is_active = true) AS active_count
FROM home_hot_products
UNION ALL
SELECT 
  'home_new_products' AS table_name,
  COUNT(*) AS total_count,
  COUNT(*) FILTER (WHERE is_active = true) AS active_count
FROM home_new_products
UNION ALL
SELECT 
  'home_daily_deals' AS table_name,
  COUNT(*) AS total_count,
  COUNT(*) FILTER (WHERE is_active = true) AS active_count
FROM home_daily_deals;

