-- =====================================================
-- 058_verify_updated_at_root_cause.sql
-- 验证脚本：定位 updated_at 报错的真实根因
-- 
-- 请在 Supabase SQL Editor 中【逐条】执行以下 SQL
-- =====================================================

-- ========================
-- 【1】列出 products 上的所有用户级触发器
-- ========================
-- 说明：返回每个触发器的名称、所属表、对应函数
-- 期望：查看有哪些触发器可能会引用 updated_at

SELECT tgname, tgrelid::regclass, tgfoid::regprocedure
FROM pg_trigger
WHERE tgrelid = 'products'::regclass
  AND NOT tgisinternal;


-- ========================
-- 【2】展开触发器对应的函数定义
-- ========================
-- 说明：对上一步返回的每个触发器函数，执行此查询查看其定义
-- 用法：将 'XXX' 替换为上一步返回的 tgfoid::regprocedure 值
--       例如：SELECT pg_get_functiondef('validate_product_consistency()'::regprocedure);

-- 示例（根据实际触发器函数名修改）：
-- SELECT pg_get_functiondef('validate_product_consistency()'::regprocedure);
-- SELECT pg_get_functiondef('auto_update_product_status()'::regprocedure);


-- ========================
-- 【3】全库扫描是否仍存在 NEW.updated_at 引用
-- ========================
-- 说明：扫描所有用户自定义函数，查找是否有引用 new.updated_at
-- 期望：返回 0 行（表示已无引用）

SELECT n.nspname, p.proname
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND pg_get_functiondef(p.oid) ILIKE '%new.updated_at%';


-- ========================
-- 【4】验证 UPDATE products 是否成功
-- ========================
-- 说明：直接执行 UPDATE，观察是否报错
-- 期望：执行成功，不报 "record new has no field updated_at" 错误

UPDATE products
SET name = name
WHERE id = (SELECT id FROM products LIMIT 1);
