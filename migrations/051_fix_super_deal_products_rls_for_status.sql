-- Migration: Fix RLS policy for super_deal_products to use status field
-- Created: 2024
-- Description: Updates RLS policy to use status field instead of is_active + stock > 0
--              Allows ON_SALE, SOLD_OUT, SCHEDULED to be visible to frontend
--              Prevents OFF_SALE from being visible to frontend

-- ============================================================================
-- 修复 super_deal_products 表的 RLS 策略
-- ============================================================================
-- 
-- 问题：
-- - 旧策略使用 is_active = true AND stock > 0
-- - 导致 SOLD_OUT (stock = 0) 和 SCHEDULED 商品被过滤
-- - 违反业务规则：SOLD_OUT 商品应前端可见
--
-- 修复方案：
-- - 使用 status 字段替代 is_active
-- - 允许 ON_SALE, SOLD_OUT, SCHEDULED 状态前端可见
-- - 禁止 OFF_SALE 状态前端可见
-- - 移除 stock > 0 限制（stock 判断应在应用层）
-- ============================================================================

-- 步骤 1：删除旧的公共查询策略（如果存在）
DROP POLICY IF EXISTS "Public can view active super deal products" ON super_deal_products;

-- 步骤 2：创建新的公共查询策略
-- 规则：允许查询 ON_SALE, SOLD_OUT, SCHEDULED 状态的商品
-- 规则：禁止查询 OFF_SALE 状态的商品
-- 规则：不再使用 is_active 字段
-- 规则：不再使用 stock > 0 限制
CREATE POLICY "Public can view active super deal products"
  ON super_deal_products
  FOR SELECT
  TO anon, authenticated, public
  USING (
    status IN ('ON_SALE', 'SOLD_OUT', 'SCHEDULED')
  );

-- 注意：
-- - 管理员策略保持不变（Admins can view all super deal products）
-- - 管理员仍可查看所有状态（包括 OFF_SALE）
-- - 其他策略（INSERT, UPDATE, DELETE）保持不变

-- ============================================================================
-- 验证查询（可选，用于手动验证）
-- ============================================================================
-- 
-- 验证 RLS 策略是否正确工作：
-- 
-- 1. 测试公共查询（应返回 ON_SALE, SOLD_OUT, SCHEDULED）：
--    SELECT id, title, status, stock 
--    FROM super_deal_products
--    ORDER BY status;
--
-- 2. 验证 OFF_SALE 商品不可见（公共用户）：
--    SELECT COUNT(*) FROM super_deal_products WHERE status = 'OFF_SALE';
--
-- 3. 验证管理员可查看所有商品：
--    -- 管理员登录后执行
--    SELECT status, COUNT(*) FROM super_deal_products GROUP BY status;
-- ============================================================================
