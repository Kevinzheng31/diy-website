-- ==================================================
-- 修复：商品 status 状态机问题
-- 问题：trigger / function / 手动 UPDATE 在 status 流转中互相覆盖
-- 修复目标：确保状态优先级正确，禁止库存系统覆盖管理员设置
-- ==================================================
-- 
-- 状态枚举：ON_SALE / OFF_SALE / SOLD_OUT / SCHEDULED
-- 
-- 状态职责拆分：
-- - 管理员手动：OFF_SALE / SCHEDULED / ON_SALE
-- - 调度系统：SCHEDULED → ON_SALE（仅当 scheduled_at <= now()）
-- - 库存系统：仅允许 ON_SALE ↔ SOLD_OUT
-- 
-- 绝对禁止：
-- - 库存 trigger 修改 OFF_SALE
-- - 库存 trigger 修改 SCHEDULED
-- 
-- 最终优先级（从高到低）：
-- OFF_SALE > SCHEDULED（未到期） > ON_SALE / SOLD_OUT（仅库存决定）
-- ==================================================

-- ==================================================
-- 第一部分：诊断脚本（任务1和任务2）
-- ==================================================

-- 【任务1｜复现问题】
-- 说明：以下SQL用于在数据库中执行，复现问题场景
-- 需要替换 <PRODUCT_ID> 为实际的产品ID

/*
-- 步骤1：选择一个测试产品（替换为实际ID）
DO $$
DECLARE
  test_product_id UUID;
BEGIN
  -- 选择一个存在的产品ID（使用第一个找到的）
  SELECT id INTO test_product_id 
  FROM products 
  WHERE id IS NOT NULL
  ORDER BY created_at DESC
  FETCH FIRST 1 ROW ONLY;
  
  IF test_product_id IS NULL THEN
    RAISE EXCEPTION '没有找到可用的产品ID';
  END IF;
  
  RAISE NOTICE '测试产品ID: %', test_product_id;
  
  -- 显示初始状态
  RAISE NOTICE '=== 初始状态 ===';
  PERFORM * FROM products WHERE id = test_product_id;
END $$;

-- 步骤2：手动设置状态为 OFF_SALE
UPDATE products 
SET status = 'OFF_SALE', stock = 0
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

-- 步骤3：手动更新库存（模拟库存变化）
UPDATE products 
SET stock = 10
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

-- 步骤4：设置状态为 SCHEDULED
UPDATE products 
SET status = 'SCHEDULED', scheduled_at = NOW() + INTERVAL '1 day', stock = 5
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

-- 步骤5：手动更新库存（应该不改变状态）
UPDATE products 
SET stock = 0
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

-- 步骤6：调用 process_scheduled_products（应该不改变未到期的）
SELECT process_scheduled_products();

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';
*/

-- 【任务2｜定位覆盖源头】
-- 查询所有相关 trigger 和函数

/*
-- 查询 products 表的所有 trigger
SELECT 
  tgname AS trigger_name,
  pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'products'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

-- 查询 super_deal_products 表的所有 trigger
SELECT 
  tgname AS trigger_name,
  pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'super_deal_products'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

-- 查询 auto_update_product_status_on_stock_change 函数定义
SELECT 
  p.proname AS function_name,
  pg_get_functiondef(p.oid) AS function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname = 'auto_update_product_status_on_stock_change'
  AND n.nspname = 'public';

-- 查询 process_scheduled_products 函数定义
SELECT 
  p.proname AS function_name,
  pg_get_functiondef(p.oid) AS function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname = 'process_scheduled_products'
  AND n.nspname = 'public';
*/

-- ==================================================
-- 第二部分：修复方案（任务3）
-- ==================================================

-- A. 修复 trigger 函数：仅当状态为 ON_SALE 或 SOLD_OUT 时才允许库存系统修改
CREATE OR REPLACE FUNCTION auto_update_product_status_on_stock_change()
RETURNS TRIGGER AS $$
BEGIN
  -- 【关键修复】仅当 stock 实际变化时才触发状态转换
  -- 且仅当状态为 ON_SALE 或 SOLD_OUT 时才允许修改
  -- OFF_SALE 和 SCHEDULED 必须直接返回，不得修改
  
  -- 如果状态是 OFF_SALE 或 SCHEDULED，直接返回，不做任何修改
  IF NEW.status IN ('OFF_SALE', 'SCHEDULED') THEN
    RETURN NEW;
  END IF;
  
  -- 仅处理 ON_SALE 和 SOLD_OUT 状态
  -- 当库存变为0或负数时，如果状态是ON_SALE，自动转为SOLD_OUT
  IF (OLD.stock IS DISTINCT FROM NEW.stock) AND NEW.stock <= 0 AND NEW.status = 'ON_SALE' THEN
    NEW.status := 'SOLD_OUT';
  END IF;
  
  -- 当库存恢复为正数时，如果状态是SOLD_OUT，自动转为ON_SALE
  IF (OLD.stock IS DISTINCT FROM NEW.stock) AND NEW.stock > 0 AND NEW.status = 'SOLD_OUT' THEN
    NEW.status := 'ON_SALE';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION auto_update_product_status_on_stock_change() IS 
'自动更新商品状态（仅当库存变化且状态为ON_SALE/SOLD_OUT时）。禁止修改OFF_SALE和SCHEDULED状态。';

-- 重新创建 trigger（仅当 stock 变化时触发，不包括 status 变化）
DROP TRIGGER IF EXISTS trigger_auto_update_product_status ON products;
CREATE TRIGGER trigger_auto_update_product_status
  BEFORE UPDATE ON products
  FOR EACH ROW
  WHEN (OLD.stock IS DISTINCT FROM NEW.stock)
  EXECUTE FUNCTION auto_update_product_status_on_stock_change();

-- 为 super_deal_products 表重新创建 trigger
DROP TRIGGER IF EXISTS trigger_auto_update_super_deal_status ON super_deal_products;
CREATE TRIGGER trigger_auto_update_super_deal_status
  BEFORE UPDATE ON super_deal_products
  FOR EACH ROW
  WHEN (OLD.stock IS DISTINCT FROM NEW.stock)
  EXECUTE FUNCTION auto_update_product_status_on_stock_change();

-- B. 修复 process_scheduled_products() 函数：考虑库存情况
CREATE OR REPLACE FUNCTION process_scheduled_products()
RETURNS TABLE(updated_count INTEGER) AS $$
DECLARE
  updated_rows INTEGER := 0;
  products_updated INTEGER;
  deals_updated INTEGER;
BEGIN
  -- 只处理 status='SCHEDULED' AND scheduled_at <= now() 的商品
  -- 转换后：
  --   - stock > 0 → ON_SALE
  --   - stock <= 0 → SOLD_OUT
  -- 转换后清空 scheduled_at
  
  -- 处理 products 表
  UPDATE products
  SET 
    status = CASE 
      WHEN stock > 0 THEN 'ON_SALE'
      ELSE 'SOLD_OUT'
    END,
    scheduled_at = NULL
  WHERE status = 'SCHEDULED'
    AND scheduled_at IS NOT NULL
    AND scheduled_at <= NOW();
  
  GET DIAGNOSTICS products_updated = ROW_COUNT;
  updated_rows := updated_rows + products_updated;
  
  -- 同样处理 super_deal_products 表
  UPDATE super_deal_products
  SET 
    status = CASE 
      WHEN stock > 0 THEN 'ON_SALE'
      ELSE 'SOLD_OUT'
    END,
    scheduled_at = NULL
  WHERE status = 'SCHEDULED'
    AND scheduled_at IS NOT NULL
    AND scheduled_at <= NOW();
  
  GET DIAGNOSTICS deals_updated = ROW_COUNT;
  updated_rows := updated_rows + deals_updated;
  
  RETURN QUERY SELECT updated_rows;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION process_scheduled_products() IS 
'处理到期的定时上架商品：将SCHEDULED状态转为ON_SALE（stock>0）或SOLD_OUT（stock<=0），并清空scheduled_at。只处理scheduled_at<=now()的商品。';

-- ==================================================
-- 第三部分：验证脚本（任务4）
-- ==================================================

/*
-- 验证脚本（替换 <PRODUCT_ID> 为实际的产品ID）

-- 场景1：OFF_SALE 状态不应被库存覆盖
UPDATE products 
SET status = 'OFF_SALE', stock = 0
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

UPDATE products 
SET stock = 10
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';
-- 预期：status 仍为 OFF_SALE，stock 为 10

-- 场景2：SCHEDULED 状态不应被库存覆盖
UPDATE products 
SET status = 'SCHEDULED', scheduled_at = NOW() + INTERVAL '1 day', stock = 5
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

UPDATE products 
SET stock = 0
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';
-- 预期：status 仍为 SCHEDULED，stock 为 0

-- 场景3：ON_SALE + stock=0 → SOLD_OUT
UPDATE products 
SET status = 'ON_SALE', stock = 10
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

UPDATE products 
SET stock = 0
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';
-- 预期：status 为 SOLD_OUT，stock 为 0

-- 场景4：SOLD_OUT + stock>0 → ON_SALE
UPDATE products 
SET status = 'SOLD_OUT', stock = 0
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

UPDATE products 
SET stock = 10
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';
-- 预期：status 为 ON_SALE，stock 为 10

-- 场景5：SCHEDULED 到期 + stock>0 → ON_SALE
UPDATE products 
SET status = 'SCHEDULED', scheduled_at = NOW() - INTERVAL '1 hour', stock = 5
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

SELECT process_scheduled_products();

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';
-- 预期：status 为 ON_SALE，stock 为 5，scheduled_at 为 NULL

-- 场景6：SCHEDULED 到期 + stock=0 → SOLD_OUT
UPDATE products 
SET status = 'SCHEDULED', scheduled_at = NOW() - INTERVAL '1 hour', stock = 0
WHERE id = '<PRODUCT_ID>';

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';

SELECT process_scheduled_products();

SELECT id, status, stock, scheduled_at 
FROM products 
WHERE id = '<PRODUCT_ID>';
-- 预期：status 为 SOLD_OUT，stock 为 0，scheduled_at 为 NULL
*/

