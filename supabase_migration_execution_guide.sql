-- ============================================================================
-- Supabase SQL Editor 执行指南：商品状态统一迁移
-- ============================================================================
-- 说明：此文件包含完整的迁移执行步骤，可直接在 Supabase SQL Editor 中执行
-- 执行顺序：0 -> A -> B -> C -> D -> E（每个部分单独执行，执行完一个再执行下一个）
-- ============================================================================

-- ============================================================================
-- 0) 结构探测 SQL（第一步：执行此部分，检查当前表结构）
-- ============================================================================

-- 0.1 检查 products 表是否存在 scheduled_at 字段
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  CASE 
    WHEN column_name IS NULL THEN '字段不存在（需要迁移）'
    ELSE '字段已存在（可跳过创建）'
  END as migration_status
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'products'
  AND column_name = 'scheduled_at';

-- 0.2 检查 super_deal_products 表是否存在 scheduled_at 字段
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  CASE 
    WHEN column_name IS NULL THEN '字段不存在（需要迁移）'
    ELSE '字段已存在（可跳过创建）'
  END as migration_status
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'super_deal_products'
  AND column_name = 'scheduled_at';

-- 0.3 检查 products 表的 status 字段类型
SELECT 
  table_name,
  column_name,
  data_type,
  udt_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'products'
  AND column_name = 'status';

-- 0.4 检查 super_deal_products 表的 status 字段类型
SELECT 
  table_name,
  column_name,
  data_type,
  udt_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'super_deal_products'
  AND column_name = 'status';

-- 0.5 检查是否存在 CHECK 约束
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'products'::regclass
  AND conname = 'products_status_check';

SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'super_deal_products'::regclass
  AND conname = 'super_deal_products_status_check';

-- ============================================================================
-- A) 预检查 SQL（第二步：执行此部分，查看当前状态值分布）
-- 注意：此步骤不引用 scheduled_at 字段（因为可能尚未创建）
-- ============================================================================

-- A1. 查看 products.status 的所有 distinct 值与数量
SELECT 
  status,
  COUNT(*) as count,
  COUNT(*) * 100.0 / SUM(COUNT(*)) OVER () as percentage
FROM products
GROUP BY status
ORDER BY count DESC;

-- A2. 查看 super_deal_products.status 的所有 distinct 值与数量
SELECT 
  status,
  COUNT(*) as count,
  COUNT(*) * 100.0 / SUM(COUNT(*)) OVER () as percentage
FROM super_deal_products
GROUP BY status
ORDER BY count DESC;

-- A3. 列出所有不在合法枚举值中的记录（products 表）
-- 注意：此查询不引用 scheduled_at 字段
SELECT 
  id,
  name,
  status,
  stock,
  'products' as table_name,
  CASE 
    WHEN status IS NULL THEN 'NULL（将转换为 OFF_SALE）'
    WHEN status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED') THEN '非法状态值（将转换）'
    ELSE '合法状态'
  END as migration_plan
FROM products
WHERE status IS NULL 
   OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED')
ORDER BY status, id
LIMIT 100;

-- A4. 列出所有不在合法枚举值中的记录（super_deal_products 表）
-- 注意：此查询不引用 scheduled_at 字段
SELECT 
  id,
  title as name,
  status,
  stock,
  'super_deal_products' as table_name,
  CASE 
    WHEN status IS NULL THEN 'NULL（将转换为 OFF_SALE）'
    WHEN status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED') THEN '非法状态值（将转换）'
    ELSE '合法状态'
  END as migration_plan
FROM super_deal_products
WHERE status IS NULL 
   OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED')
ORDER BY status, id
LIMIT 100;

-- ============================================================================
-- B) 清洗 SQL（第三步：执行此部分，清洗所有旧状态值）
-- 注意：此步骤会先删除约束，然后清洗数据，但不创建 scheduled_at 字段
-- ============================================================================

-- B1. 删除 products 表的 CHECK 约束（如果存在）
DO $$
BEGIN
  ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
  RAISE NOTICE '已删除 products 表的 status CHECK 约束（如果存在）';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '删除约束时出错（可能约束不存在）: %', SQLERRM;
END $$;

-- B2. 删除 super_deal_products 表的 CHECK 约束（如果存在）
DO $$
BEGIN
  ALTER TABLE super_deal_products DROP CONSTRAINT IF EXISTS super_deal_products_status_check;
  RAISE NOTICE '已删除 super_deal_products 表的 status CHECK 约束（如果存在）';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '删除约束时出错（可能约束不存在）: %', SQLERRM;
END $$;

-- B3. 清洗 products 表的状态值
DO $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  -- 将所有可能的"上架"状态值转换为 ON_SALE（不区分大小写和空格）
  UPDATE products
  SET status = 'ON_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'on_shelf', 'on shelf', 'onshelf', 'on-shelf',
    'active', 'activated', 'enabled', 'enable',
    'true', 't', 'yes', 'y', '1',
    'available', 'live', 'published'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE 'products: 已转换 % 条上架状态为 ON_SALE', cleaned_count;

  -- 将所有可能的"下架"状态值转换为 OFF_SALE（不区分大小写和空格）
  UPDATE products
  SET status = 'OFF_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'off_shelf', 'off shelf', 'offshelf', 'off-shelf',
    'inactive', 'disabled', 'disable', 'deactivated',
    'false', 'f', 'no', 'n', '0',
    'hidden', 'archived', 'deleted', 'removed',
    'off', 'unavailable', 'unpublished'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE 'products: 已转换 % 条下架状态为 OFF_SALE', cleaned_count;

  -- 将 NULL 状态转换为 OFF_SALE
  UPDATE products
  SET status = 'OFF_SALE'
  WHERE status IS NULL;
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'products: 已转换 % 条 NULL 状态为 OFF_SALE', cleaned_count;
  END IF;

  -- 如果 status = 'ON_SALE' 且 stock <= 0，转换为 'SOLD_OUT'（售空）
  UPDATE products
  SET status = 'SOLD_OUT'
  WHERE status = 'ON_SALE' AND (stock IS NULL OR stock <= 0);
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'products: 已转换 % 条库存为0的上架商品为 SOLD_OUT', cleaned_count;
  END IF;

  -- 最后安全处理：将任何不属于新枚举值的状态统一转换为 'OFF_SALE'
  UPDATE products
  SET status = 'OFF_SALE'
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'products: 已转换 % 条未知状态为 OFF_SALE', cleaned_count;
  END IF;

  RAISE NOTICE 'products 表状态清洗完成';
END $$;

-- B4. 清洗 super_deal_products 表的状态值
DO $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  -- 将所有可能的"上架"状态值转换为 ON_SALE（不区分大小写和空格）
  UPDATE super_deal_products
  SET status = 'ON_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'on_shelf', 'on shelf', 'onshelf', 'on-shelf',
    'active', 'activated', 'enabled', 'enable',
    'true', 't', 'yes', 'y', '1',
    'available', 'live', 'published'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE 'super_deal_products: 已转换 % 条上架状态为 ON_SALE', cleaned_count;

  -- 将所有可能的"下架"状态值转换为 OFF_SALE（不区分大小写和空格）
  UPDATE super_deal_products
  SET status = 'OFF_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'off_shelf', 'off shelf', 'offshelf', 'off-shelf',
    'inactive', 'disabled', 'disable', 'deactivated',
    'false', 'f', 'no', 'n', '0',
    'hidden', 'archived', 'deleted', 'removed',
    'off', 'unavailable', 'unpublished'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE 'super_deal_products: 已转换 % 条下架状态为 OFF_SALE', cleaned_count;

  -- 将 NULL 状态转换为 OFF_SALE
  UPDATE super_deal_products
  SET status = 'OFF_SALE'
  WHERE status IS NULL;
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'super_deal_products: 已转换 % 条 NULL 状态为 OFF_SALE', cleaned_count;
  END IF;

  -- 如果 status = 'ON_SALE' 且 stock <= 0，转换为 'SOLD_OUT'（售空）
  UPDATE super_deal_products
  SET status = 'SOLD_OUT'
  WHERE status = 'ON_SALE' AND (stock IS NULL OR stock <= 0);
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'super_deal_products: 已转换 % 条库存为0的上架商品为 SOLD_OUT', cleaned_count;
  END IF;

  -- 最后安全处理：将任何不属于新枚举值的状态统一转换为 'OFF_SALE'
  UPDATE super_deal_products
  SET status = 'OFF_SALE'
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'super_deal_products: 已转换 % 条未知状态为 OFF_SALE', cleaned_count;
  END IF;

  RAISE NOTICE 'super_deal_products 表状态清洗完成';
END $$;

-- ============================================================================
-- C) 断言 SQL（第四步：执行此部分，验证清洗结果）
-- 注意：此步骤验证清洗结果，但不依赖 scheduled_at 字段
-- ============================================================================

-- C1. 验证 products 表是否还有非法状态值
DO $$
DECLARE
  invalid_count INTEGER;
  invalid_statuses TEXT;
BEGIN
  SELECT COUNT(*), STRING_AGG(DISTINCT status, ', ' ORDER BY status)
  INTO invalid_count, invalid_statuses
  FROM products
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');

  IF invalid_count > 0 THEN
    RAISE EXCEPTION '断言失败：products 表中仍存在 % 条非法状态记录。状态值: %', invalid_count, invalid_statuses;
  END IF;

  RAISE NOTICE '验证通过：products 表所有状态值合法';
END $$;

-- C2. 验证 super_deal_products 表是否还有非法状态值
DO $$
DECLARE
  invalid_count INTEGER;
  invalid_statuses TEXT;
BEGIN
  SELECT COUNT(*), STRING_AGG(DISTINCT status, ', ' ORDER BY status)
  INTO invalid_count, invalid_statuses
  FROM super_deal_products
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');

  IF invalid_count > 0 THEN
    RAISE EXCEPTION '断言失败：super_deal_products 表中仍存在 % 条非法状态记录。状态值: %', invalid_count, invalid_statuses;
  END IF;

  RAISE NOTICE '验证通过：super_deal_products 表所有状态值合法';
END $$;

-- ============================================================================
-- D) 迁移 SQL（第五步：执行此部分，创建字段、约束、触发器和函数）
-- 注意：此步骤会创建 scheduled_at 字段，之后可以使用该字段
-- ============================================================================

-- D1. 为 products 表添加 scheduled_at 字段（如果不存在）
ALTER TABLE products
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- D2. 为 super_deal_products 表添加 scheduled_at 字段（如果不存在）
ALTER TABLE super_deal_products
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- D3. 处理定时上架逻辑（如果有 scheduled_at 且在未来，转为 SCHEDULED）
DO $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  -- products 表：如果 scheduled_at 不为空且在未来，转为 SCHEDULED
  UPDATE products
  SET status = 'SCHEDULED'
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at > NOW()
    AND status = 'ON_SALE';
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'products: 已转换 % 条定时上架商品为 SCHEDULED', cleaned_count;
  END IF;

  -- products 表：如果 scheduled_at 不为空且已过期，转为 ON_SALE 并清空 scheduled_at
  UPDATE products
  SET status = 'ON_SALE', scheduled_at = NULL
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at <= NOW()
    AND status = 'SCHEDULED';
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'products: 已转换 % 条到期的定时上架商品为 ON_SALE', cleaned_count;
  END IF;

  -- super_deal_products 表：如果 scheduled_at 不为空且在未来，转为 SCHEDULED
  UPDATE super_deal_products
  SET status = 'SCHEDULED'
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at > NOW()
    AND status = 'ON_SALE';
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'super_deal_products: 已转换 % 条定时上架商品为 SCHEDULED', cleaned_count;
  END IF;

  -- super_deal_products 表：如果 scheduled_at 不为空且已过期，转为 ON_SALE 并清空 scheduled_at
  UPDATE super_deal_products
  SET status = 'ON_SALE', scheduled_at = NULL
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at <= NOW()
    AND status = 'SCHEDULED';
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE 'super_deal_products: 已转换 % 条到期的定时上架商品为 ON_SALE', cleaned_count;
  END IF;
END $$;

-- D4. 重新添加 products 表的 CHECK 约束
DO $$
BEGIN
  ALTER TABLE products ADD CONSTRAINT products_status_check 
    CHECK (status IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED'));
  RAISE NOTICE '已重新添加 products 表的 status CHECK 约束';
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'products_status_check 约束已存在，跳过创建';
END $$;

-- D5. 重新添加 super_deal_products 表的 CHECK 约束
DO $$
BEGIN
  ALTER TABLE super_deal_products ADD CONSTRAINT super_deal_products_status_check 
    CHECK (status IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED'));
  RAISE NOTICE '已重新添加 super_deal_products 表的 status CHECK 约束';
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'super_deal_products_status_check 约束已存在，跳过创建';
END $$;

-- D6. 添加注释
COMMENT ON COLUMN products.status IS '商品状态：ON_SALE(上架), OFF_SALE(下架), SOLD_OUT(售空), SCHEDULED(定时上架)';
COMMENT ON COLUMN products.scheduled_at IS '定时上架时间（仅当 status = SCHEDULED 时使用）';
COMMENT ON COLUMN super_deal_products.status IS '商品状态：ON_SALE(上架), OFF_SALE(下架), SOLD_OUT(售空), SCHEDULED(定时上架)';
COMMENT ON COLUMN super_deal_products.scheduled_at IS '定时上架时间（仅当 status = SCHEDULED 时使用）';

-- D7. 创建触发器函数（自动将库存为0的上架商品转为售空）
CREATE OR REPLACE FUNCTION auto_update_product_status_on_stock_change()
RETURNS TRIGGER AS $$
BEGIN
  -- 当库存变为0或负数时，如果状态是ON_SALE，自动转为SOLD_OUT
  -- 注意：不要修改 OFF_SALE 和 SCHEDULED 状态
  IF NEW.stock <= 0 AND NEW.status = 'ON_SALE' THEN
    NEW.status := 'SOLD_OUT';
  END IF;
  
  -- 当库存恢复为正数时，如果状态是SOLD_OUT，自动转为ON_SALE
  -- 注意：不要修改 OFF_SALE 和 SCHEDULED 状态
  IF NEW.stock > 0 AND NEW.status = 'SOLD_OUT' THEN
    NEW.status := 'ON_SALE';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- D8. 为 products 表创建触发器
DROP TRIGGER IF EXISTS trigger_auto_update_product_status ON products;
CREATE TRIGGER trigger_auto_update_product_status
  BEFORE UPDATE ON products
  FOR EACH ROW
  WHEN (OLD.stock IS DISTINCT FROM NEW.stock OR OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION auto_update_product_status_on_stock_change();

-- D9. 为 super_deal_products 表创建触发器
DROP TRIGGER IF EXISTS trigger_auto_update_super_deal_status ON super_deal_products;
CREATE TRIGGER trigger_auto_update_super_deal_status
  BEFORE UPDATE ON super_deal_products
  FOR EACH ROW
  WHEN (OLD.stock IS DISTINCT FROM NEW.stock OR OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION auto_update_product_status_on_stock_change();

-- D10. 创建定时任务函数（将到期的SCHEDULED商品转为ON_SALE）
CREATE OR REPLACE FUNCTION process_scheduled_products()
RETURNS TABLE(updated_count INTEGER) AS $$
DECLARE
  updated_rows INTEGER;
BEGIN
  -- 将到期的SCHEDULED商品转为ON_SALE
  UPDATE products
  SET status = 'ON_SALE', scheduled_at = NULL
  WHERE status = 'SCHEDULED'
    AND scheduled_at IS NOT NULL
    AND scheduled_at <= NOW();
  
  GET DIAGNOSTICS updated_rows = ROW_COUNT;
  
  -- 同样处理 super_deal_products
  UPDATE super_deal_products
  SET status = 'ON_SALE', scheduled_at = NULL
  WHERE status = 'SCHEDULED'
    AND scheduled_at IS NOT NULL
    AND scheduled_at <= NOW();
  
  GET DIAGNOSTICS updated_rows = updated_rows + ROW_COUNT;
  
  RETURN QUERY SELECT updated_rows;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION process_scheduled_products() IS '处理到期的定时上架商品，将SCHEDULED状态转为ON_SALE';

-- ============================================================================
-- E) 最终验证 SQL（第六步：执行此部分，验证最终状态）
-- 注意：此步骤可以使用 scheduled_at 字段（因为 D 步骤已创建）
-- ============================================================================

-- E1. 再次查看 products.status 的所有 distinct 值与数量
SELECT 
  status,
  COUNT(*) as count,
  COUNT(*) * 100.0 / SUM(COUNT(*)) OVER () as percentage
FROM products
GROUP BY status
ORDER BY count DESC;

-- E2. 再次查看 super_deal_products.status 的所有 distinct 值与数量
SELECT 
  status,
  COUNT(*) as count,
  COUNT(*) * 100.0 / SUM(COUNT(*)) OVER () as percentage
FROM super_deal_products
GROUP BY status
ORDER BY count DESC;

-- E3. 验证 OFF_SALE 状态的商品（应该不可见，API层会过滤）
SELECT 
  id,
  name,
  status,
  stock,
  'OFF_SALE - 应该不可见（API层过滤）' as expected_behavior
FROM products
WHERE status = 'OFF_SALE'
LIMIT 10;

-- E4. 验证 SOLD_OUT 状态的商品（应该可见但不可购买）
SELECT 
  id,
  name,
  status,
  stock,
  'SOLD_OUT - 可见但不可购买' as expected_behavior
FROM products
WHERE status = 'SOLD_OUT'
LIMIT 10;

-- E5. 验证 SCHEDULED 状态的商品（应该可见但不可购买，显示 scheduled_at）
SELECT 
  id,
  name,
  status,
  stock,
  scheduled_at,
  'SCHEDULED - 可见但不可购买，显示上架时间' as expected_behavior
FROM products
WHERE status = 'SCHEDULED'
LIMIT 10;

-- E6. 验证 ON_SALE 状态的商品（应该正常购买）
SELECT 
  id,
  name,
  status,
  stock,
  'ON_SALE - 正常购买' as expected_behavior
FROM products
WHERE status = 'ON_SALE'
  AND stock > 0
LIMIT 10;

-- E7. 验证约束是否存在
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'products'::regclass
  AND conname = 'products_status_check';

SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'super_deal_products'::regclass
  AND conname = 'super_deal_products_status_check';

-- E8. 验证触发器是否存在
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name IN (
  'trigger_auto_update_product_status',
  'trigger_auto_update_super_deal_status'
)
ORDER BY trigger_name;

-- E9. 验证函数是否存在
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_name IN (
  'auto_update_product_status_on_stock_change',
  'process_scheduled_products'
)
ORDER BY routine_name;

-- E10. 验证 scheduled_at 字段是否存在
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('products', 'super_deal_products')
  AND column_name = 'scheduled_at'
ORDER BY table_name;
