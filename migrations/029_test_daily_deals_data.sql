-- Migration: Test data for daily deals module
-- Created: 2024
-- Description: Creates test data to verify daily deals filtering and deduplication
-- WARNING: This is for testing only. Remove or comment out in production.

-- ==================================================
-- 测试数据说明
-- ==================================================
-- 1. 未来时间（应隐藏）- start_at 在未来
-- 2. 已过期（应隐藏）- end_at 在过去
-- 3. 长期有效（应显示）- end_at = NULL
-- 4. 同一商品两条记录（只显示一个）- 相同 product_id，不同 order_index

-- ==================================================
-- 前置条件：确保有产品数据
-- ==================================================
-- 如果 products 表为空，请先插入一些测试产品
-- 本脚本假设至少有一个产品存在

-- ==================================================
-- 清理旧的测试数据（可选，谨慎使用）
-- ==================================================
-- DELETE FROM home_daily_deals WHERE id::text LIKE 'test-%';
-- 注意：上面的 DELETE 语句已注释，如需清理测试数据请手动执行

-- ==================================================
-- 创建测试数据
-- ==================================================
DO $$
DECLARE
  test_product_id UUID;
  test_product_id_2 UUID;
  now_time TIMESTAMP WITH TIME ZONE := NOW();
  future_time TIMESTAMP WITH TIME ZONE := NOW() + INTERVAL '7 days';
  past_time TIMESTAMP WITH TIME ZONE := NOW() - INTERVAL '7 days';
BEGIN
  -- 获取第一个产品 ID（如果存在）
  SELECT id INTO test_product_id FROM products LIMIT 1;
  
  -- 获取第二个产品 ID（如果存在）
  SELECT id INTO test_product_id_2 FROM products OFFSET 1 LIMIT 1;
  
  -- 如果没有产品，使用默认 UUID（会导致外键错误，但脚本不会崩溃）
  IF test_product_id IS NULL THEN
    RAISE NOTICE '警告：products 表为空，请先创建产品数据';
    test_product_id := '00000000-0000-0000-0000-000000000001'::UUID;
  END IF;
  
  -- 如果没有第二个产品，使用第一个产品（用于测试重复）
  IF test_product_id_2 IS NULL THEN
    test_product_id_2 := test_product_id;
  END IF;

  -- 1. 未来时间（应隐藏）- start_at 在未来
  INSERT INTO home_daily_deals (
    id,
    product_id,
    order_index,
    is_active,
    start_at,
    end_at,
    created_at
  ) VALUES (
    gen_random_uuid(),
    test_product_id,
    10,
    true,
    future_time,  -- 未来时间，应隐藏
    future_time + INTERVAL '30 days',
    now_time
  ) ON CONFLICT DO NOTHING;

  -- 2. 已过期（应隐藏）- end_at 在过去
  INSERT INTO home_daily_deals (
    id,
    product_id,
    order_index,
    is_active,
    start_at,
    end_at,
    created_at
  ) VALUES (
    gen_random_uuid(),
    test_product_id,
    20,
    true,
    past_time - INTERVAL '30 days',  -- 开始时间在过去
    past_time,  -- 结束时间在过去，应隐藏
    now_time
  ) ON CONFLICT DO NOTHING;

  -- 3. 长期有效（应显示）- end_at = NULL, order_index = 1
  INSERT INTO home_daily_deals (
    id,
    product_id,
    order_index,
    is_active,
    start_at,
    end_at,
    created_at
  ) VALUES (
    gen_random_uuid(),
    test_product_id,
    1,
    true,
    past_time,  -- 开始时间在过去
    NULL,  -- 长期有效，应显示
    now_time
  ) ON CONFLICT DO NOTHING;

  -- 4. 当前有效（应显示）- 有明确的结束时间，order_index = 2
  INSERT INTO home_daily_deals (
    id,
    product_id,
    order_index,
    is_active,
    start_at,
    end_at,
    created_at
  ) VALUES (
    gen_random_uuid(),
    test_product_id_2,
    2,
    true,
    past_time,  -- 开始时间在过去
    future_time,  -- 结束时间在未来，应显示
    now_time
  ) ON CONFLICT DO NOTHING;

  -- 5. 同一商品两条记录（只显示一个）- 相同 product_id，不同 order_index
  -- 第一条：order_index = 3（应该被显示，因为 order_index 更小）
  INSERT INTO home_daily_deals (
    id,
    product_id,
    order_index,
    is_active,
    start_at,
    end_at,
    created_at
  ) VALUES (
    gen_random_uuid(),
    test_product_id_2,
    3,
    true,
    past_time,
    future_time,
    now_time
  ) ON CONFLICT DO NOTHING;

  -- 第二条：order_index = 5（应该被隐藏，因为 order_index 更大）
  INSERT INTO home_daily_deals (
    id,
    product_id,
    order_index,
    is_active,
    start_at,
    end_at,
    created_at
  ) VALUES (
    gen_random_uuid(),
    test_product_id_2,  -- 相同的 product_id
    5,  -- 更大的 order_index，应该被去重
    true,
    past_time,
    future_time,
    now_time
  ) ON CONFLICT DO NOTHING;

  -- 6. 禁用状态（应隐藏）- is_active = false
  INSERT INTO home_daily_deals (
    id,
    product_id,
    order_index,
    is_active,
    start_at,
    end_at,
    created_at
  ) VALUES (
    gen_random_uuid(),
    test_product_id,
    4,
    false,  -- 禁用状态，应隐藏
    past_time,
    future_time,
    now_time
  ) ON CONFLICT DO NOTHING;

  RAISE NOTICE '测试数据创建完成';
  RAISE NOTICE '预期结果：只显示 order_index = 1, 2, 3 的记录（长期有效、当前有效、去重后的记录）';
END $$;

-- ==================================================
-- 验证查询（用于测试）
-- ==================================================
-- 执行以下查询来验证过滤逻辑：
-- 
-- SELECT 
--   id,
--   product_id,
--   order_index,
--   is_active,
--   start_at,
--   end_at,
--   CASE 
--     WHEN is_active = false THEN '隐藏：已禁用'
--     WHEN start_at > NOW() THEN '隐藏：未开始'
--     WHEN end_at IS NOT NULL AND end_at < NOW() THEN '隐藏：已过期'
--     WHEN end_at IS NULL THEN '显示：长期有效'
--     ELSE '显示：当前有效'
--   END AS status
-- FROM home_daily_deals
-- ORDER BY order_index;

