-- =====================================================
-- 056_verify.sql
-- P0 迁移验证脚本
-- 
-- 设计原则：
-- 1. 机器可失败：DO $$ 中用 RAISE EXCEPTION 中断非法状态
-- 2. 人类可见：END $$ 后用 SELECT 输出结果到 Results 面板
-- =====================================================

-- =====================================================
-- 第 1 层：DO $$ 验证层（只负责失败）
-- =====================================================
DO $$
DECLARE
    v_cat_invalid INTEGER;
    v_prod_invalid INTEGER;
    v_types_count INTEGER;
    v_cat_count INTEGER;
    v_constraint_count INTEGER;
BEGIN
    -- 1. 检查 categories 非法 domain
    SELECT COUNT(*) INTO v_cat_invalid 
    FROM categories 
    WHERE domain NOT IN ('parts', 'builds', 'peripherals');
    
    IF v_cat_invalid > 0 THEN
        RAISE EXCEPTION '✗ 验证失败: categories 存在 % 条非法 domain', v_cat_invalid;
    END IF;
    
    -- 2. 检查 products 非法 domain
    SELECT COUNT(*) INTO v_prod_invalid 
    FROM products 
    WHERE domain NOT IN ('parts', 'builds', 'peripherals');
    
    IF v_prod_invalid > 0 THEN
        RAISE EXCEPTION '✗ 验证失败: products 存在 % 条非法 domain', v_prod_invalid;
    END IF;
    
    -- 3. 检查 product_types 数量
    SELECT COUNT(*) INTO v_types_count FROM product_types;
    
    IF v_types_count < 12 THEN
        RAISE EXCEPTION '✗ 验证失败: product_types 数量不足 (当前: %, 要求: >= 12)', v_types_count;
    END IF;
    
    -- 4. 检查 domain CHECK 约束数量（categories + products + product_types 至少 3 个）
    SELECT COUNT(*) INTO v_constraint_count 
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    WHERE t.relname IN ('categories', 'products', 'product_types')
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) LIKE '%domain%';
    
    IF v_constraint_count < 3 THEN
        RAISE EXCEPTION '✗ 验证失败: domain CHECK 约束数量不足 (当前: %, 要求: >= 3)', v_constraint_count;
    END IF;
    
    -- 5. 检查核心类型是否存在
    IF NOT EXISTS (SELECT 1 FROM product_types WHERE code = 'cpu') THEN
        RAISE EXCEPTION '✗ 验证失败: 缺少 product_type: cpu';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM product_types WHERE code = 'gpu') THEN
        RAISE EXCEPTION '✗ 验证失败: 缺少 product_type: gpu';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM product_types WHERE code = 'ram') THEN
        RAISE EXCEPTION '✗ 验证失败: 缺少 product_type: ram';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM product_types WHERE code = 'ssd') THEN
        RAISE EXCEPTION '✗ 验证失败: 缺少 product_type: ssd';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM product_types WHERE code = 'build') THEN
        RAISE EXCEPTION '✗ 验证失败: 缺少 product_type: build';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM product_types WHERE code = 'mouse') THEN
        RAISE EXCEPTION '✗ 验证失败: 缺少 product_type: mouse';
    END IF;
    
    -- 如果走到这里，说明全部通过
END $$;

-- =====================================================
-- 第 2 层：SELECT 展示层（人类可见结果）
-- 以下查询只在 DO $$ 成功后执行
-- Results 面板必须能看到这些输出
-- =====================================================

-- 2.1 最终验证状态汇总（单表输出）
SELECT '✓ P0 迁移验证通过' AS status, now() AS verified_at;

-- 2.2 categories 验证结果
SELECT 
    'categories' AS table_name,
    COUNT(*) AS total_count,
    COUNT(*) FILTER (WHERE domain = 'parts') AS parts_count,
    COUNT(*) FILTER (WHERE domain = 'builds') AS builds_count,
    COUNT(*) FILTER (WHERE domain = 'peripherals') AS peripherals_count,
    COUNT(*) FILTER (WHERE domain NOT IN ('parts', 'builds', 'peripherals')) AS invalid_count
FROM categories;

-- 2.3 product_types 验证结果
SELECT 
    'product_types' AS table_name,
    COUNT(*) AS total_count,
    COUNT(*) FILTER (WHERE domain = 'parts') AS parts_count,
    COUNT(*) FILTER (WHERE domain = 'builds') AS builds_count,
    COUNT(*) FILTER (WHERE domain = 'peripherals') AS peripherals_count
FROM product_types;

-- 2.4 products 验证结果
SELECT 
    'products' AS table_name,
    COUNT(*) AS total_count,
    COUNT(*) FILTER (WHERE domain = 'parts') AS parts_count,
    COUNT(*) FILTER (WHERE domain = 'builds') AS builds_count,
    COUNT(*) FILTER (WHERE domain = 'peripherals') AS peripherals_count,
    COUNT(*) FILTER (WHERE domain NOT IN ('parts', 'builds', 'peripherals')) AS invalid_count
FROM products;

-- 2.5 CHECK 约束验证结果
SELECT 
    t.relname AS table_name,
    c.conname AS constraint_name,
    pg_get_constraintdef(c.oid) AS definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
WHERE t.relname IN ('categories', 'products', 'product_types')
  AND c.contype = 'c'
  AND pg_get_constraintdef(c.oid) LIKE '%domain%'
ORDER BY t.relname;

-- 2.6 核心 product_types 列表
SELECT code, name, domain 
FROM product_types 
WHERE code IN ('cpu', 'gpu', 'ram', 'ssd', 'build', 'mouse', 'keyboard', 'monitor', 'motherboard', 'psu', 'cooler', 'case')
ORDER BY domain, sort_order;

-- 2.7 RLS 策略汇总
SELECT 
    tablename,
    COUNT(*) AS policy_count
FROM pg_policies 
WHERE tablename IN ('categories', 'product_types', 'products')
GROUP BY tablename
ORDER BY tablename;
