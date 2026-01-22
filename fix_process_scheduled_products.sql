-- ============================================================================
-- 修复 process_scheduled_products() 函数的语法错误
-- 在 Supabase SQL Editor 中执行此脚本
-- ============================================================================

-- 修复后的函数定义（已修复语法错误并考虑库存情况）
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
  
  -- 修复：使用临时变量，不能直接在 GET DIAGNOSTICS 中使用表达式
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
  
  -- 修复：使用临时变量，不能直接在 GET DIAGNOSTICS 中使用表达式
  GET DIAGNOSTICS deals_updated = ROW_COUNT;
  updated_rows := updated_rows + deals_updated;
  
  RETURN QUERY SELECT updated_rows;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION process_scheduled_products() IS 
'处理到期的定时上架商品：将SCHEDULED状态转为ON_SALE（stock>0）或SOLD_OUT（stock<=0），并清空scheduled_at。只处理scheduled_at<=now()的商品。';

-- ============================================================================
-- 验证函数是否成功创建
-- ============================================================================
SELECT 
  '函数创建检查' as check_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc p
      JOIN pg_namespace n ON p.pronamespace = n.oid
      WHERE n.nspname = 'public'
        AND p.proname = 'process_scheduled_products'
    ) THEN '✅ 函数已成功创建'
    ELSE '❌ 函数创建失败'
  END as status;

-- ============================================================================
-- 测试函数执行（可选，如果有测试数据）
-- ============================================================================
-- SELECT process_scheduled_products();
