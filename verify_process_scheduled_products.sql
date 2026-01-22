-- ============================================================================
-- 验证 process_scheduled_products() 函数
-- 在 Supabase SQL Editor 中执行此脚本进行完整验证
-- ============================================================================

-- 步骤 1：检查函数是否存在
SELECT 
  '步骤1：函数存在性检查' as step,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc p
      JOIN pg_namespace n ON p.pronamespace = n.oid
      WHERE n.nspname = 'public'
        AND p.proname = 'process_scheduled_products'
    ) THEN '✅ 函数存在'
    ELSE '❌ 函数不存在（需要先执行 fix_process_scheduled_products.sql）'
  END as status;

-- 步骤 2：检查函数定义（查看是否有语法错误）
SELECT 
  '步骤2：函数定义检查' as step,
  pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname = 'process_scheduled_products';

-- 步骤 3：检查当前 SCHEDULED 商品数量
SELECT 
  '步骤3：当前SCHEDULED商品统计' as step,
  'products' as table_name,
  COUNT(*) FILTER (WHERE status = 'SCHEDULED' AND scheduled_at IS NOT NULL AND scheduled_at <= NOW()) as expired_scheduled_count,
  COUNT(*) FILTER (WHERE status = 'SCHEDULED') as total_scheduled_count
FROM products
UNION ALL
SELECT 
  '步骤3：当前SCHEDULED商品统计' as step,
  'super_deal_products' as table_name,
  COUNT(*) FILTER (WHERE status = 'SCHEDULED' AND scheduled_at IS NOT NULL AND scheduled_at <= NOW()) as expired_scheduled_count,
  COUNT(*) FILTER (WHERE status = 'SCHEDULED') as total_scheduled_count
FROM super_deal_products;

-- 步骤 4：执行函数（测试）
SELECT 
  '步骤4：执行函数测试' as step,
  updated_count as result
FROM process_scheduled_products();

-- 步骤 5：验证执行结果（检查是否有商品被转换）
SELECT 
  '步骤5：验证执行结果' as step,
  'products' as table_name,
  COUNT(*) FILTER (WHERE status = 'ON_SALE' AND scheduled_at IS NULL) as on_sale_count,
  COUNT(*) FILTER (WHERE status = 'SOLD_OUT' AND scheduled_at IS NULL) as sold_out_count,
  COUNT(*) FILTER (WHERE status = 'SCHEDULED' AND scheduled_at IS NOT NULL AND scheduled_at <= NOW()) as still_scheduled_expired
FROM products
UNION ALL
SELECT 
  '步骤5：验证执行结果' as step,
  'super_deal_products' as table_name,
  COUNT(*) FILTER (WHERE status = 'ON_SALE' AND scheduled_at IS NULL) as on_sale_count,
  COUNT(*) FILTER (WHERE status = 'SOLD_OUT' AND scheduled_at IS NULL) as sold_out_count,
  COUNT(*) FILTER (WHERE status = 'SCHEDULED' AND scheduled_at IS NOT NULL AND scheduled_at <= NOW()) as still_scheduled_expired
FROM super_deal_products;
