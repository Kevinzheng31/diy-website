-- =====================================================
-- 058_fix_products_trigger_remove_updated_at_reference.sql
-- 修复 products 触发器引用不存在字段 updated_at 的问题
-- 
-- 错误根因：
--   PostgreSQL 报错: record "new" has no field "updated_at"
--   原因：products 表当前结构中不存在 updated_at 字段，
--   但 056 迁移创建的 update_products_updated_at 触发器
--   调用 update_updated_at_column() 函数访问 NEW.updated_at
--
-- 修复原则：
--   1. ❌ 禁止新增 updated_at 字段（products 表结构是唯一真相）
--   2. ✅ 删除 products 表上引用 updated_at 的触发器
--   3. 保留 update_updated_at_column() 函数（其他表如
--      home_hot_products, home_recommend_builds 等仍在使用）
-- =====================================================

-- Step 1: 删除 products 表上引用 updated_at 的触发器
DROP TRIGGER IF EXISTS update_products_updated_at ON products;

-- Step 2: 验证修复
DO $$
DECLARE
    v_trigger_exists BOOLEAN;
    v_has_updated_at BOOLEAN;
BEGIN
    -- 检查触发器是否已删除
    SELECT EXISTS (
        SELECT 1 FROM pg_trigger t
        JOIN pg_class c ON t.tgrelid = c.oid
        WHERE c.relname = 'products' 
          AND t.tgname = 'update_products_updated_at'
          AND NOT t.tgisinternal
    ) INTO v_trigger_exists;
    
    IF v_trigger_exists THEN
        RAISE EXCEPTION '修复失败：update_products_updated_at 触发器仍然存在';
    END IF;
    
    -- 确认 products 表没有 updated_at 字段（符合预期）
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'products' AND column_name = 'updated_at'
    ) INTO v_has_updated_at;
    
    IF v_has_updated_at THEN
        RAISE NOTICE '注意：products 表存在 updated_at 字段，触发器本可保留';
    ELSE
        RAISE NOTICE '✓ 确认 products 表无 updated_at 字段，触发器删除是正确的';
    END IF;
    
    RAISE NOTICE '✓ 修复完成：已删除 update_products_updated_at 触发器';
END $$;

-- Step 3: 记录修复信息
COMMENT ON TABLE products IS '商品表 - 注意：此表无 updated_at 字段，不使用自动更新时间触发器';
