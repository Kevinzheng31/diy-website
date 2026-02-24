-- =====================================================
-- 055_add_product_domain_system.sql
-- 商品分类系统重构：添加 product_domain 产品域分类
-- =====================================================

-- 说明：
-- 将平台商品正式分为三个一级大类（Product Domain）：
-- - part: 电脑配件（CPU、主板、显卡、内存、存储、电源、散热器、机箱/风扇）
-- - build: 整机配置（入门级、主流级、高端级、旗舰级）
-- - peripheral: 外设设备（鼠标、键盘、显示器、耳机/音频、摄像头、其他外设）

-- =====================================================
-- 1. 创建 product_domain 枚举类型（如果不存在）
-- =====================================================
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_domain_enum') THEN
        CREATE TYPE product_domain_enum AS ENUM ('part', 'build', 'peripheral');
    END IF;
END $$;

-- =====================================================
-- 2. 为 categories 表添加 domain 和 order_index 字段
-- =====================================================
ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS domain TEXT DEFAULT 'part' CHECK (domain IN ('part', 'build', 'peripheral'));

ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;

-- 添加 domain 列的注释
COMMENT ON COLUMN categories.domain IS '分类所属的产品域：part(电脑配件), build(整机配置), peripheral(外设设备)';
COMMENT ON COLUMN categories.order_index IS '分类在同一 domain 内的排序索引，数字越小越靠前';

-- =====================================================
-- 3. 为 products 表添加 product_domain 字段
-- =====================================================
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS product_domain TEXT DEFAULT 'part' CHECK (product_domain IN ('part', 'build', 'peripheral'));

COMMENT ON COLUMN products.product_domain IS '商品所属的产品域：part(电脑配件), build(整机配置), peripheral(外设设备)';

-- =====================================================
-- 4. 更新现有分类的 domain 和 order_index
-- =====================================================

-- 电脑配件分类 (part)
UPDATE categories SET domain = 'part', order_index = 1 WHERE slug = 'cpu';
UPDATE categories SET domain = 'part', order_index = 2 WHERE slug = 'motherboard';
UPDATE categories SET domain = 'part', order_index = 3 WHERE slug = 'gpu';
UPDATE categories SET domain = 'part', order_index = 4 WHERE slug = 'memory';
UPDATE categories SET domain = 'part', order_index = 5 WHERE slug = 'storage';
UPDATE categories SET domain = 'part', order_index = 6 WHERE slug = 'psu';
UPDATE categories SET domain = 'part', order_index = 7 WHERE slug = 'cooler';
UPDATE categories SET domain = 'part', order_index = 8 WHERE slug IN ('case', 'case-fan', 'chassis');

-- 整机配置分类 (build)
UPDATE categories SET domain = 'build', order_index = 1 WHERE slug = 'entry-build';
UPDATE categories SET domain = 'build', order_index = 2 WHERE slug = 'mid-build';
UPDATE categories SET domain = 'build', order_index = 3 WHERE slug = 'high-build';
UPDATE categories SET domain = 'build', order_index = 4 WHERE slug = 'ultimate-build';

-- =====================================================
-- 5. 插入外设设备分类 (peripheral)
-- =====================================================

-- 插入外设分类（如果不存在）
INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '鼠标', 
    'mouse', 
    'peripheral', 
    1, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'mouse');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '键盘', 
    'keyboard', 
    'peripheral', 
    2, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'keyboard');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '显示器', 
    'monitor', 
    'peripheral', 
    3, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'monitor');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '耳机/音频', 
    'audio', 
    'peripheral', 
    4, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'audio');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '摄像头', 
    'webcam', 
    'peripheral', 
    5, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'webcam');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '其他外设', 
    'other-peripheral', 
    'peripheral', 
    6, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'other-peripheral');

-- =====================================================
-- 6. 确保整机配置分类存在
-- =====================================================

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '入门级整机', 
    'entry-build', 
    'build', 
    1, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'entry-build');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '主流级整机', 
    'mid-build', 
    'build', 
    2, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'mid-build');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '高端整机', 
    'high-build', 
    'build', 
    3, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'high-build');

INSERT INTO categories (id, name, slug, domain, order_index, created_at, updated_at)
SELECT 
    gen_random_uuid(), 
    '旗舰级整机', 
    'ultimate-build', 
    'build', 
    4, 
    NOW(), 
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'ultimate-build');

-- =====================================================
-- 7. 根据 category_id 自动同步现有商品的 product_domain
-- =====================================================
UPDATE products p
SET product_domain = c.domain
FROM categories c
WHERE p.category_id = c.id
  AND c.domain IS NOT NULL;

-- =====================================================
-- 8. 创建索引以优化查询性能
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_categories_domain ON categories(domain);
CREATE INDEX IF NOT EXISTS idx_categories_order_index ON categories(order_index);
CREATE INDEX IF NOT EXISTS idx_products_product_domain ON products(product_domain);
CREATE INDEX IF NOT EXISTS idx_categories_domain_order ON categories(domain, order_index);

-- =====================================================
-- 9. 验证迁移结果
-- =====================================================
DO $$
DECLARE
    part_count INTEGER;
    build_count INTEGER;
    peripheral_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO part_count FROM categories WHERE domain = 'part';
    SELECT COUNT(*) INTO build_count FROM categories WHERE domain = 'build';
    SELECT COUNT(*) INTO peripheral_count FROM categories WHERE domain = 'peripheral';
    
    RAISE NOTICE '分类统计: 电脑配件(part)=%个, 整机配置(build)=%个, 外设设备(peripheral)=%个', 
        part_count, build_count, peripheral_count;
END $$;
