-- ==================================================
-- 回归测试：商品 status 状态机（048 + 049 迁移验证）
-- ==================================================
-- 测试目标：验证 048 和 049 迁移是否"整体正确且闭环"
-- 
-- 测试范围：
-- - 048_unify_product_status_enum_to_on_sale_off_sale_sold_out_scheduled.sql
-- - 049_fix_product_status_state_machine.sql
-- ==================================================

DO $$
DECLARE
  -- 0️⃣ 测试初始化：显式声明测试用 product_id
  test_product_id UUID;
  test_product_name TEXT := '状态机回归测试商品_' || TO_CHAR(NOW(), 'YYYYMMDDHH24MISS');
  test_category_id UUID;
  test_passed INTEGER := 0;
  test_failed INTEGER := 0;
  test_total INTEGER := 0;
  current_status TEXT;
  current_stock INTEGER;
  current_scheduled_at TIMESTAMPTZ;
  check_constraint_exists BOOLEAN;
  invalid_status_test_result TEXT;
BEGIN
  RAISE NOTICE '==================================================';
  RAISE NOTICE '开始回归测试：商品 status 状态机（048 + 049）';
  RAISE NOTICE '==================================================';
  
  -- ==================================================
  -- 0️⃣ 测试初始化
  -- ==================================================
  RAISE NOTICE '';
  RAISE NOTICE '【0️⃣ 测试初始化】';
  
  -- 生成一个明确的测试用 product_id（使用 uuid_generate_v4 或固定的测试 UUID）
  -- 这里我们使用一个固定的测试 UUID 以确保可重复性
  test_product_id := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID;
  
  -- 查询一个存在的 category_id（如果 categories 表有数据）
  -- 注意：category_id 字段有 NOT NULL 约束，必须提供一个有效的 category_id
  SELECT id INTO test_category_id
  FROM categories
  LIMIT 1;
  
  -- 如果 categories 表为空，抛出异常
  IF test_category_id IS NULL THEN
    RAISE EXCEPTION '测试失败：categories 表为空。请先执行 migrations/003_insert_categories.sql 或确保 categories 表中有数据。';
  END IF;
  
  RAISE NOTICE '使用 category_id: %', test_category_id;
  
  -- 清理并插入测试商品（如果已存在则更新，否则插入）
  -- 注意：category_id 字段是必需的（NOT NULL 约束）
  -- 只使用测试状态机所必需的字段（status, stock, scheduled_at）
  INSERT INTO products (
    id,
    name,
    category_id,
    stock,
    status,
    scheduled_at
  ) VALUES (
    test_product_id,
    test_product_name,
    test_category_id,
    10,
    'ON_SALE',
    NULL
  )
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    stock = EXCLUDED.stock,
    status = EXCLUDED.status,
    scheduled_at = EXCLUDED.scheduled_at;
  
  RAISE NOTICE '测试商品ID: %', test_product_id;
  RAISE NOTICE '测试商品名称: %', test_product_name;
  
  -- 验证初始状态
  SELECT status, stock, scheduled_at 
  INTO current_status, current_stock, current_scheduled_at
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status IS NULL THEN
    RAISE EXCEPTION '初始化失败：无法创建或找到测试商品';
  END IF;
  
  RAISE NOTICE '初始状态: status=%, stock=%, scheduled_at=%', current_status, current_stock, current_scheduled_at;
  
  -- ==================================================
  -- 1️⃣ 枚举与约束验证（048）
  -- ==================================================
  RAISE NOTICE '';
  RAISE NOTICE '【1️⃣ 枚举与约束验证（048）】';
  
  -- 1.1 验证 status CHECK 约束是否存在
  test_total := test_total + 1;
  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'products'::regclass
      AND conname = 'products_status_check'
      AND contype = 'c'
  ) INTO check_constraint_exists;
  
  IF check_constraint_exists THEN
    RAISE NOTICE '✅ 1.1 status CHECK 约束存在';
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 1.1 status CHECK 约束不存在';
    test_failed := test_failed + 1;
  END IF;
  
  -- 1.2 验证 status 枚举值仅允许：ON_SALE / OFF_SALE / SOLD_OUT / SCHEDULED
  test_total := test_total + 1;
  BEGIN
    UPDATE products 
    SET status = 'ON_SALE'
    WHERE id = test_product_id;
    
    UPDATE products 
    SET status = 'OFF_SALE'
    WHERE id = test_product_id;
    
    UPDATE products 
    SET status = 'SOLD_OUT'
    WHERE id = test_product_id;
    
    UPDATE products 
    SET status = 'SCHEDULED'
    WHERE id = test_product_id;
    
    RAISE NOTICE '✅ 1.2 合法状态值（ON_SALE/OFF_SALE/SOLD_OUT/SCHEDULED）可以设置';
    test_passed := test_passed + 1;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE NOTICE '❌ 1.2 合法状态值设置失败: %', SQLERRM;
      test_failed := test_failed + 1;
  END;
  
  -- 1.3 尝试非法 status（应失败）
  test_total := test_total + 1;
  BEGIN
    UPDATE products 
    SET status = 'INVALID_STATUS'
    WHERE id = test_product_id;
    
    RAISE NOTICE '❌ 1.3 非法状态值（INVALID_STATUS）应该被拒绝，但设置成功了';
    test_failed := test_failed + 1;
  EXCEPTION
    WHEN check_violation THEN
      RAISE NOTICE '✅ 1.3 非法状态值（INVALID_STATUS）被正确拒绝';
      test_passed := test_passed + 1;
    WHEN OTHERS THEN
      RAISE NOTICE '❌ 1.3 非法状态值测试出现意外错误: %', SQLERRM;
      test_failed := test_failed + 1;
  END;
  
  -- 恢复测试商品状态
  UPDATE products 
  SET status = 'ON_SALE', stock = 10, scheduled_at = NULL
  WHERE id = test_product_id;
  
  -- ==================================================
  -- 2️⃣ Trigger 安全性验证（049）
  -- ==================================================
  RAISE NOTICE '';
  RAISE NOTICE '【2️⃣ Trigger 安全性验证（049）】';
  
  -- 2.1 OFF_SALE 永不被库存覆盖
  RAISE NOTICE '';
  RAISE NOTICE '2.1 OFF_SALE 永不被库存覆盖';
  test_total := test_total + 1;
  
  -- 设置 status=OFF_SALE, stock=0
  UPDATE products 
  SET status = 'OFF_SALE', stock = 0
  WHERE id = test_product_id;
  
  -- UPDATE stock
  UPDATE products 
  SET stock = 100
  WHERE id = test_product_id;
  
  -- 断言 status 仍为 OFF_SALE
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'OFF_SALE' THEN
    RAISE NOTICE '✅ 2.1 OFF_SALE 状态未被库存覆盖（status=%）', current_status;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 2.1 OFF_SALE 状态被库存覆盖（status=%，预期=OFF_SALE）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- 2.2 SCHEDULED 永不被库存覆盖
  RAISE NOTICE '';
  RAISE NOTICE '2.2 SCHEDULED 永不被库存覆盖';
  test_total := test_total + 1;
  
  -- 设置 status=SCHEDULED, scheduled_at=未来时间, stock=5
  UPDATE products 
  SET status = 'SCHEDULED', scheduled_at = NOW() + INTERVAL '1 day', stock = 5
  WHERE id = test_product_id;
  
  -- UPDATE stock
  UPDATE products 
  SET stock = 0
  WHERE id = test_product_id;
  
  -- 断言 status 仍为 SCHEDULED
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'SCHEDULED' THEN
    RAISE NOTICE '✅ 2.2 SCHEDULED 状态未被库存覆盖（status=%）', current_status;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 2.2 SCHEDULED 状态被库存覆盖（status=%，预期=SCHEDULED）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- ==================================================
  -- 3️⃣ 库存驱动状态验证（049）
  -- ==================================================
  RAISE NOTICE '';
  RAISE NOTICE '【3️⃣ 库存驱动状态验证（049）】';
  
  -- 3.1 ON_SALE + stock=0 → SOLD_OUT
  RAISE NOTICE '';
  RAISE NOTICE '3.1 ON_SALE + stock=0 → SOLD_OUT';
  test_total := test_total + 1;
  
  UPDATE products 
  SET status = 'ON_SALE', stock = 10
  WHERE id = test_product_id;
  
  UPDATE products 
  SET stock = 0
  WHERE id = test_product_id;
  
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'SOLD_OUT' THEN
    RAISE NOTICE '✅ 3.1 ON_SALE + stock=0 → SOLD_OUT（status=%）', current_status;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 3.1 ON_SALE + stock=0 未转换为 SOLD_OUT（status=%，预期=SOLD_OUT）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- 3.2 SOLD_OUT + stock>0 → ON_SALE
  RAISE NOTICE '';
  RAISE NOTICE '3.2 SOLD_OUT + stock>0 → ON_SALE';
  test_total := test_total + 1;
  
  -- 当前状态应该是 SOLD_OUT（从上一步）
  UPDATE products 
  SET stock = 10
  WHERE id = test_product_id;
  
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'ON_SALE' THEN
    RAISE NOTICE '✅ 3.2 SOLD_OUT + stock>0 → ON_SALE（status=%）', current_status;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 3.2 SOLD_OUT + stock>0 未转换为 ON_SALE（status=%，预期=ON_SALE）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- ==================================================
  -- 4️⃣ 调度驱动状态验证（048 + 049）
  -- ==================================================
  RAISE NOTICE '';
  RAISE NOTICE '【4️⃣ 调度驱动状态验证（048 + 049）】';
  
  -- 4.1 SCHEDULED + scheduled_at > now()（未到期，不应被处理）
  RAISE NOTICE '';
  RAISE NOTICE '4.1 SCHEDULED + scheduled_at > now()（未到期，不应被处理）';
  test_total := test_total + 1;
  
  UPDATE products 
  SET status = 'SCHEDULED', scheduled_at = NOW() + INTERVAL '1 day', stock = 5
  WHERE id = test_product_id;
  
  PERFORM process_scheduled_products();
  
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'SCHEDULED' THEN
    RAISE NOTICE '✅ 4.1 SCHEDULED（未到期）未被处理（status=%）', current_status;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 4.1 SCHEDULED（未到期）被错误处理（status=%，预期=SCHEDULED）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- 4.2 SCHEDULED + scheduled_at <= now() + stock>0 → ON_SALE
  RAISE NOTICE '';
  RAISE NOTICE '4.2 SCHEDULED + scheduled_at <= now() + stock>0 → ON_SALE';
  test_total := test_total + 1;
  
  UPDATE products 
  SET status = 'SCHEDULED', scheduled_at = NOW() - INTERVAL '1 hour', stock = 5
  WHERE id = test_product_id;
  
  PERFORM process_scheduled_products();
  
  SELECT status, scheduled_at 
  INTO current_status, current_scheduled_at
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'ON_SALE' AND current_scheduled_at IS NULL THEN
    RAISE NOTICE '✅ 4.2 SCHEDULED（到期）+ stock>0 → ON_SALE（status=%，scheduled_at=%）', current_status, current_scheduled_at;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 4.2 SCHEDULED（到期）+ stock>0 未正确转换（status=%，scheduled_at=%，预期=ON_SALE, NULL）', current_status, current_scheduled_at;
    test_failed := test_failed + 1;
  END IF;
  
  -- 4.3 SCHEDULED + scheduled_at <= now() + stock=0 → SOLD_OUT
  RAISE NOTICE '';
  RAISE NOTICE '4.3 SCHEDULED + scheduled_at <= now() + stock=0 → SOLD_OUT';
  test_total := test_total + 1;
  
  UPDATE products 
  SET status = 'SCHEDULED', scheduled_at = NOW() - INTERVAL '1 hour', stock = 0
  WHERE id = test_product_id;
  
  PERFORM process_scheduled_products();
  
  SELECT status, scheduled_at 
  INTO current_status, current_scheduled_at
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'SOLD_OUT' AND current_scheduled_at IS NULL THEN
    RAISE NOTICE '✅ 4.3 SCHEDULED（到期）+ stock=0 → SOLD_OUT（status=%，scheduled_at=%）', current_status, current_scheduled_at;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 4.3 SCHEDULED（到期）+ stock=0 未正确转换（status=%，scheduled_at=%，预期=SOLD_OUT, NULL）', current_status, current_scheduled_at;
    test_failed := test_failed + 1;
  END IF;
  
  -- ==================================================
  -- 5️⃣ 交叉冲突回归测试（关键）
  -- ==================================================
  RAISE NOTICE '';
  RAISE NOTICE '【5️⃣ 交叉冲突回归测试（关键）】';
  
  -- 5.1 SCHEDULED → ON_SALE → stock=0（不会跳过规则）
  RAISE NOTICE '';
  RAISE NOTICE '5.1 SCHEDULED → ON_SALE → stock=0（不会跳过规则）';
  test_total := test_total + 1;
  
  -- 设置为 SCHEDULED（已到期）
  UPDATE products 
  SET status = 'SCHEDULED', scheduled_at = NOW() - INTERVAL '1 hour', stock = 5
  WHERE id = test_product_id;
  
  -- 调用 process_scheduled_products()，应该转为 ON_SALE
  PERFORM process_scheduled_products();
  
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'ON_SALE' THEN
    -- 现在设置为 stock=0，应该转为 SOLD_OUT
    UPDATE products 
    SET stock = 0
    WHERE id = test_product_id;
    
    SELECT status INTO current_status
    FROM products 
    WHERE id = test_product_id;
    
    IF current_status = 'SOLD_OUT' THEN
      RAISE NOTICE '✅ 5.1 SCHEDULED → ON_SALE → stock=0 → SOLD_OUT（status=%）', current_status;
      test_passed := test_passed + 1;
    ELSE
      RAISE NOTICE '❌ 5.1 SCHEDULED → ON_SALE → stock=0 未转换为 SOLD_OUT（status=%，预期=SOLD_OUT）', current_status;
      test_failed := test_failed + 1;
    END IF;
  ELSE
    RAISE NOTICE '❌ 5.1 SCHEDULED（到期）未转为 ON_SALE（status=%，预期=ON_SALE）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- 5.2 OFF_SALE → stock>0（不会被 trigger 改为 ON_SALE）
  RAISE NOTICE '';
  RAISE NOTICE '5.2 OFF_SALE → stock>0（不会被 trigger 改为 ON_SALE）';
  test_total := test_total + 1;
  
  UPDATE products 
  SET status = 'OFF_SALE', stock = 0
  WHERE id = test_product_id;
  
  UPDATE products 
  SET stock = 100
  WHERE id = test_product_id;
  
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'OFF_SALE' THEN
    RAISE NOTICE '✅ 5.2 OFF_SALE + stock>0 未被 trigger 改为 ON_SALE（status=%）', current_status;
    test_passed := test_passed + 1;
  ELSE
    RAISE NOTICE '❌ 5.2 OFF_SALE + stock>0 被 trigger 错误改为其他状态（status=%，预期=OFF_SALE）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- 5.3 ON_SALE → SCHEDULED（管理员手动，trigger 不抢权）
  RAISE NOTICE '';
  RAISE NOTICE '5.3 ON_SALE → SCHEDULED（管理员手动，trigger 不抢权）';
  test_total := test_total + 1;
  
  UPDATE products 
  SET status = 'ON_SALE', stock = 10
  WHERE id = test_product_id;
  
  -- 管理员手动设置为 SCHEDULED
  UPDATE products 
  SET status = 'SCHEDULED', scheduled_at = NOW() + INTERVAL '1 day'
  WHERE id = test_product_id;
  
  SELECT status INTO current_status
  FROM products 
  WHERE id = test_product_id;
  
  IF current_status = 'SCHEDULED' THEN
    -- 进一步验证：即使更新 stock，SCHEDULED 也不应被覆盖
    UPDATE products 
    SET stock = 0
    WHERE id = test_product_id;
    
    SELECT status INTO current_status
    FROM products 
    WHERE id = test_product_id;
    
    IF current_status = 'SCHEDULED' THEN
      RAISE NOTICE '✅ 5.3 ON_SALE → SCHEDULED（管理员手动）未被 trigger 覆盖（status=%）', current_status;
      test_passed := test_passed + 1;
    ELSE
      RAISE NOTICE '❌ 5.3 SCHEDULED 被 trigger 错误覆盖（status=%，预期=SCHEDULED）', current_status;
      test_failed := test_failed + 1;
    END IF;
  ELSE
    RAISE NOTICE '❌ 5.3 ON_SALE → SCHEDULED 设置失败（status=%，预期=SCHEDULED）', current_status;
    test_failed := test_failed + 1;
  END IF;
  
  -- ==================================================
  -- 6️⃣ 最终结论输出
  -- ==================================================
  RAISE NOTICE '';
  RAISE NOTICE '==================================================';
  RAISE NOTICE '【6️⃣ 最终结论输出】';
  RAISE NOTICE '==================================================';
  RAISE NOTICE '总测试数: %', test_total;
  RAISE NOTICE '通过: %', test_passed;
  RAISE NOTICE '失败: %', test_failed;
  RAISE NOTICE '';
  
  IF test_failed = 0 THEN
    RAISE NOTICE '✅ 048 + 049 状态机回归测试通过：是';
    RAISE NOTICE '';
    RAISE NOTICE '所有测试用例均通过，状态机逻辑正确且闭环。';
  ELSE
    RAISE NOTICE '❌ 048 + 049 状态机回归测试通过：否';
    RAISE NOTICE '';
    RAISE NOTICE '有 % 个测试用例失败，请检查状态机逻辑。', test_failed;
    RAISE EXCEPTION '回归测试失败：有 % 个测试用例未通过', test_failed;
  END IF;
  
  RAISE NOTICE '==================================================';
  RAISE NOTICE '测试完成';
  RAISE NOTICE '==================================================';
  
  -- 清理测试数据（可选，注释掉以保留测试数据用于手动检查）
  -- DELETE FROM products WHERE id = test_product_id;
  -- RAISE NOTICE '测试数据已清理';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '';
    RAISE NOTICE '==================================================';
    RAISE NOTICE '测试过程中发生异常';
    RAISE NOTICE '==================================================';
    RAISE NOTICE '错误信息: %', SQLERRM;
    RAISE NOTICE '错误详情: %', SQLSTATE;
    RAISE NOTICE '';
    RAISE NOTICE '❌ 048 + 049 状态机回归测试通过：否（测试异常中断）';
    RAISE;
END $$;

-- ==================================================
-- 测试结果验证（测试后执行此查询查看测试商品状态）
-- ==================================================
-- 注意：由于 DO 块使用 RAISE NOTICE 输出，Supabase SQL Editor 中可能不显示
-- 但 "Success. No rows returned" 且没有异常 = 所有测试通过
-- 
-- 执行以下查询验证测试商品状态：
SELECT 
  id, 
  name, 
  status, 
  stock, 
  scheduled_at,
  '✅ 测试已执行：测试商品存在' AS test_status
FROM products 
WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID;

