-- ============================================================================
-- 快速检查脚本：检查 super_deal_products 表的状态字段和约束
-- 在 Supabase SQL Editor 中执行此脚本，查看当前数据库状态
-- ============================================================================

-- 1. 检查 scheduled_at 字段是否存在
SELECT 
  'scheduled_at 字段检查' as check_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
        AND table_name = 'super_deal_products' 
        AND column_name = 'scheduled_at'
    ) THEN '✅ 字段已存在'
    ELSE '❌ 字段不存在（需要执行迁移）'
  END as status;

-- 2. 检查 status 字段的 CHECK 约束
SELECT 
  'status CHECK 约束检查' as check_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
      WHERE tc.table_schema = 'public'
        AND tc.table_name = 'super_deal_products'
        AND tc.constraint_name = 'super_deal_products_status_check'
    ) THEN '✅ 约束已存在'
    ELSE '❌ 约束不存在（需要执行迁移）'
  END as status;

-- 3. 检查当前 status 字段的所有可能值
SELECT 
  '当前状态值分布' as check_type,
  status,
  COUNT(*) as count
FROM super_deal_products
GROUP BY status
ORDER BY status;

-- 4. 检查是否有非法状态值（不在 4 种状态中）
SELECT 
  '非法状态值检查' as check_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM super_deal_products
      WHERE status IS NULL 
         OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED')
    ) THEN '❌ 存在非法状态值（需要执行迁移）'
    ELSE '✅ 所有状态值合法'
  END as status;

-- 5. 检查是否有 scheduled_at 数据
SELECT 
  'scheduled_at 数据检查' as check_type,
  COUNT(*) FILTER (WHERE scheduled_at IS NOT NULL) as has_scheduled_at,
  COUNT(*) FILTER (WHERE status = 'SCHEDULED' AND scheduled_at IS NULL) as scheduled_without_time,
  COUNT(*) as total_records
FROM super_deal_products;
