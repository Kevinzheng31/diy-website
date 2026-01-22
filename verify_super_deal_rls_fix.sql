-- ============================================================================
-- 验证脚本：验证 super_deal_products RLS 修复效果
-- 执行时机：执行 migration 051_fix_super_deal_products_rls_for_status.sql 后
-- ============================================================================

-- ============================================================================
-- 第一部分：验证 RLS 策略是否正确应用
-- ============================================================================

-- 1. 检查 RLS 策略是否存在且规则正确
SELECT 
  'RLS 策略检查' as check_type,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'super_deal_products'
  AND policyname = 'Public can view active super deal products'
ORDER BY policyname;

-- 2. 验证策略 USING 子句是否包含 status IN (...)
-- 应该看到：status IN ('ON_SALE', 'SOLD_OUT', 'SCHEDULED')
-- 不应该看到：is_active = true AND stock > 0

-- ============================================================================
-- 第二部分：验证数据可见性（使用匿名角色模拟）
-- ============================================================================

-- 3. 检查当前数据库中各状态商品的数量
SELECT 
  '状态分布检查' as check_type,
  status,
  COUNT(*) as count,
  SUM(CASE WHEN stock > 0 THEN 1 ELSE 0 END) as with_stock,
  SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as without_stock
FROM super_deal_products
GROUP BY status
ORDER BY status;

-- 4. 验证 SOLD_OUT 商品数量（应为非零）
SELECT 
  'SOLD_OUT 商品检查' as check_type,
  COUNT(*) as sold_out_count
FROM super_deal_products
WHERE status = 'SOLD_OUT';

-- 5. 验证 SCHEDULED 商品数量（应为非零，如果有）
SELECT 
  'SCHEDULED 商品检查' as check_type,
  COUNT(*) as scheduled_count
FROM super_deal_products
WHERE status = 'SCHEDULED';

-- 6. 验证 OFF_SALE 商品数量（应存在但不可见）
SELECT 
  'OFF_SALE 商品检查' as check_type,
  COUNT(*) as off_sale_count
FROM super_deal_products
WHERE status = 'OFF_SALE';

-- ============================================================================
-- 第三部分：模拟公共用户查询（验证 RLS 是否生效）
-- ============================================================================

-- 注意：以下查询需要在实际的 API 测试中验证
-- 此处仅提供 SQL 查询示例

-- 7. 模拟公共用户查询（应只返回 ON_SALE, SOLD_OUT, SCHEDULED）
-- 在 API 中使用 anon key 查询时，应只看到这些状态的商品
SELECT 
  '模拟公共查询（应只看到 ON_SALE, SOLD_OUT, SCHEDULED）' as check_type,
  id,
  title,
  status,
  stock,
  order_index
FROM super_deal_products
ORDER BY order_index, status;

-- 8. 验证 SOLD_OUT 商品是否在查询结果中
SELECT 
  'SOLD_OUT 商品应在查询结果中' as check_type,
  id,
  title,
  status,
  stock
FROM super_deal_products
WHERE status = 'SOLD_OUT'
ORDER BY order_index;

-- 9. 验证 OFF_SALE 商品不应在公共查询结果中（但应存在于数据库中）
-- 注意：此查询在数据库中执行会显示所有数据（因为使用了 service_role）
-- 实际验证应在 API 层面进行（使用 anon key）

-- ============================================================================
-- 第四部分：验证管理员权限（应能看到所有商品）
-- ============================================================================

-- 10. 管理员查询（应能看到所有状态）
-- 注意：此查询需要使用管理员身份执行
-- 在实际应用中，管理员策略应允许查看所有商品（包括 OFF_SALE）

-- 验证管理员策略是否存在
SELECT 
  '管理员策略检查' as check_type,
  policyname,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'super_deal_products'
  AND policyname LIKE '%Admins%'
ORDER BY policyname;

-- ============================================================================
-- 第五部分：预期结果
-- ============================================================================

-- ✅ 预期结果 1：RLS 策略应使用 status IN ('ON_SALE', 'SOLD_OUT', 'SCHEDULED')
-- ✅ 预期结果 2：SOLD_OUT 商品应能在公共查询中看到
-- ✅ 预期结果 3：SCHEDULED 商品应能在公共查询中看到
-- ✅ 预期结果 4：OFF_SALE 商品不应在公共查询中看到
-- ✅ 预期结果 5：管理员策略保持不变，仍可查看所有商品

-- ============================================================================
-- 注意事项
-- ============================================================================

-- ⚠️ 重要：此验证脚本在数据库中使用 service_role 执行，会绕过 RLS
-- ⚠️ 实际的 RLS 验证需要在 API 层面进行（使用 anon key）
-- ⚠️ 建议在以下位置验证：
--    1. API 测试：GET /api/deals（应返回 SOLD_OUT 和 SCHEDULED 商品）
--    2. 前端测试：访问超级特惠页面（应能看到 SOLD_OUT 商品）
--    3. 后台测试：管理员后台（应能看到所有状态商品）
