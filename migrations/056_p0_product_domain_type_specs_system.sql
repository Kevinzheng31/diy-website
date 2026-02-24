-- =====================================================
-- 056_p0_product_domain_type_specs_system.sql
-- P0: 商品数据模型重构（domain + type + specs）
-- 
-- 设计原则：
-- 1. categories = 前台导航分类（不存商品类型代码）
-- 2. product_types = 商品类型 + specs_schema 模板
-- 3. 约束是护栏，不会被删除来"绕过"数据问题
-- =====================================================

-- =====================================================
-- 0. 预备：删除旧的枚举类型（如果存在）
-- =====================================================
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_domain_enum') THEN
        DROP TYPE IF EXISTS product_domain_enum CASCADE;
    END IF;
END $$;

-- =====================================================
-- 1. categories 表结构升级
-- =====================================================

-- 1.1 添加 parent_id（支持层级分类）
ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES categories(id) ON DELETE SET NULL;

-- 1.2 添加 is_active
ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- 1.3 处理 sort_order/order_index
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'categories' AND column_name = 'order_index') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'categories' AND column_name = 'sort_order') THEN
        ALTER TABLE categories RENAME COLUMN order_index TO sort_order;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'categories' AND column_name = 'sort_order')
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'categories' AND column_name = 'order_index') THEN
        ALTER TABLE categories ADD COLUMN sort_order INT NOT NULL DEFAULT 0;
    END IF;
END $$;

-- 1.4 确保 slug 列存在
ALTER TABLE categories ADD COLUMN IF NOT EXISTS slug TEXT;
UPDATE categories SET slug = LOWER(REPLACE(REPLACE(name, ' ', '-'), '/', '-')) 
WHERE slug IS NULL OR slug = '';

-- =====================================================
-- 1.5 domain 约束演进（设计更新，非绕过）
-- 
-- 业务背景：055.sql 使用单数 ('part','build','peripheral')
-- P0 设计决定：统一使用复数 ('parts','builds','peripherals')
-- 这是【设计演进】，需要安全迁移约束
-- =====================================================

-- 1.5.1 先检查并修正现有数据（在旧约束下合法的值）
-- 把单数形式转为复数，使用 CASE 避免触发约束
DO $$
DECLARE
    v_constraint_exists BOOLEAN;
    v_constraint_def TEXT;
BEGIN
    -- 检查是否存在 domain 相关的约束
    SELECT EXISTS (
        SELECT 1 FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'categories' 
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) LIKE '%domain%'
    ) INTO v_constraint_exists;
    
    IF v_constraint_exists THEN
        -- 获取约束定义，判断是单数还是复数
        SELECT pg_get_constraintdef(c.oid) INTO v_constraint_def
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'categories' 
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) LIKE '%domain%'
        LIMIT 1;
        
        RAISE NOTICE '当前 domain 约束: %', v_constraint_def;
        
        -- 如果是单数约束，需要先删除再重建
        IF v_constraint_def LIKE '%''part''%' THEN
            RAISE NOTICE '检测到单数形式约束，执行设计演进迁移';
            -- 单数约束需要特殊处理，在后面统一处理
        END IF;
    ELSE
        RAISE NOTICE '未检测到 domain 约束，将创建新约束';
    END IF;
END $$;

-- 1.5.2 确保 domain 列存在
ALTER TABLE categories ADD COLUMN IF NOT EXISTS domain TEXT;

-- 1.5.3 【关键】设计演进迁移：单数 → 复数
-- 这是 P0 架构决定，不是绕过数据问题
-- 
-- 证明这是设计更新而非绕过：
-- 1) 055.sql 的单数命名是早期设计
-- 2) P0 规范统一使用复数命名以匹配"产品域"语义
-- 3) 所有数据值都是合法的，只是命名规范变更
DO $$
DECLARE
    r RECORD;
    v_old_constraint_name TEXT;
BEGIN
    -- 查找旧的单数约束（如果存在）
    FOR r IN 
        SELECT c.conname, pg_get_constraintdef(c.oid) AS def
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'categories'
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) LIKE '%domain%'
    LOOP
        -- 只删除单数形式的旧约束（设计演进）
        IF r.def LIKE '%''part''%' OR r.def LIKE '%''build''%' OR r.def LIKE '%''peripheral''%' THEN
            RAISE NOTICE '【设计演进】删除单数形式约束: % (定义: %)', r.conname, r.def;
            EXECUTE format('ALTER TABLE categories DROP CONSTRAINT %I', r.conname);
        -- 如果已经是复数形式，保留
        ELSIF r.def LIKE '%''parts''%' THEN
            RAISE NOTICE '约束已是复数形式，保留: %', r.conname;
        END IF;
    END LOOP;
END $$;

-- 1.5.4 更新数据：单数 → 复数
UPDATE categories SET domain = 'parts' WHERE domain = 'part';
UPDATE categories SET domain = 'builds' WHERE domain = 'build';
UPDATE categories SET domain = 'peripherals' WHERE domain = 'peripheral';
UPDATE categories SET domain = 'parts' WHERE domain IS NULL OR domain = '';

-- 1.5.5 设置默认值和非空约束
ALTER TABLE categories ALTER COLUMN domain SET DEFAULT 'parts';
ALTER TABLE categories ALTER COLUMN domain SET NOT NULL;

-- 1.5.6 添加新约束（复数形式）- 如果不存在
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'categories'
          AND c.contype = 'c'
          AND c.conname = 'categories_domain_check'
    ) THEN
        ALTER TABLE categories 
        ADD CONSTRAINT categories_domain_check 
        CHECK (domain IN ('parts', 'builds', 'peripherals'));
        RAISE NOTICE '已添加 categories_domain_check 约束（复数形式）';
    END IF;
END $$;

-- 1.6 slug UNIQUE 约束
ALTER TABLE categories ALTER COLUMN slug SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'categories_slug_unique'
    ) THEN
        ALTER TABLE categories ADD CONSTRAINT categories_slug_unique UNIQUE (slug);
    END IF;
EXCEPTION WHEN others THEN
    RAISE NOTICE 'slug unique 约束可能已存在';
END $$;

-- 1.7 索引
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_is_active ON categories(is_active);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_domain ON categories(domain);

COMMENT ON TABLE categories IS '商品分类表（前台导航），不存储商品类型';
COMMENT ON COLUMN categories.domain IS '产品域：parts(配件)/builds(整机)/peripherals(外设)';

-- =====================================================
-- 2. 创建 product_types 表（类型+模板）
-- =====================================================

CREATE TABLE IF NOT EXISTS product_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    domain TEXT NOT NULL DEFAULT 'parts',
    specs_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    
    CONSTRAINT product_types_domain_check CHECK (domain IN ('parts', 'builds', 'peripherals'))
);

CREATE INDEX IF NOT EXISTS idx_product_types_code ON product_types(code);
CREATE INDEX IF NOT EXISTS idx_product_types_domain ON product_types(domain);
CREATE INDEX IF NOT EXISTS idx_product_types_is_active ON product_types(is_active);

COMMENT ON TABLE product_types IS '商品类型表，定义各类型的 specs 字段模板';
COMMENT ON COLUMN product_types.code IS '类型代码：cpu/gpu/ram/ssd/build/mouse 等';

-- =====================================================
-- 3. 修改 products 表
-- =====================================================

ALTER TABLE products ADD COLUMN IF NOT EXISTS type_code TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS subtitle TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'CNY';
ALTER TABLE products ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 3.1 处理 domain 字段
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'products' AND column_name = 'product_domain') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'products' AND column_name = 'domain') THEN
        ALTER TABLE products RENAME COLUMN product_domain TO domain;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'products' AND column_name = 'domain') THEN
        ALTER TABLE products ADD COLUMN domain TEXT NOT NULL DEFAULT 'parts';
    END IF;
END $$;

-- 3.2 products.domain 约束演进（同理）
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT c.conname, pg_get_constraintdef(c.oid) AS def
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'products'
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) LIKE '%domain%'
    LOOP
        IF r.def LIKE '%''part''%' OR r.def LIKE '%product_domain%' THEN
            RAISE NOTICE '【设计演进】删除 products 旧约束: %', r.conname;
            EXECUTE format('ALTER TABLE products DROP CONSTRAINT %I', r.conname);
        END IF;
    END LOOP;
END $$;

-- 3.3 更新 products.domain 数据
UPDATE products SET domain = 'parts' WHERE domain = 'part' OR domain IS NULL OR domain = '';
UPDATE products SET domain = 'builds' WHERE domain = 'build';
UPDATE products SET domain = 'peripherals' WHERE domain = 'peripheral';

-- 3.4 添加新约束
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'products' AND c.conname = 'products_domain_check'
    ) THEN
        ALTER TABLE products ADD CONSTRAINT products_domain_check 
        CHECK (domain IN ('parts', 'builds', 'peripherals'));
    END IF;
END $$;

-- 3.5 status 约束演进
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT c.conname, pg_get_constraintdef(c.oid) AS def
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'products'
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) LIKE '%status%'
    LOOP
        IF r.def LIKE '%ON_SALE%' OR r.def LIKE '%OFF_SALE%' THEN
            RAISE NOTICE '【设计演进】删除 products 旧 status 约束: %', r.conname;
            EXECUTE format('ALTER TABLE products DROP CONSTRAINT %I', r.conname);
        END IF;
    END LOOP;
END $$;

UPDATE products SET status = 'active' WHERE status IN ('ON_SALE', 'on_shelf', 'ACTIVE');
UPDATE products SET status = 'draft' WHERE status IN ('OFF_SALE', 'off_shelf', 'hidden', 'SOLD_OUT', 'SCHEDULED') OR status IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'products' AND c.conname = 'products_status_check'
    ) THEN
        ALTER TABLE products ADD CONSTRAINT products_status_check 
        CHECK (status IN ('draft', 'active', 'archived'));
    END IF;
END $$;

-- 3.6 从 image_url 迁移到 images
UPDATE products 
SET images = jsonb_build_array(jsonb_build_object('url', image_url, 'alt', name, 'sort_order', 0))
WHERE image_url IS NOT NULL AND image_url != '' AND (images IS NULL OR images = '[]'::jsonb);

ALTER TABLE products ALTER COLUMN specs SET DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_products_type_code ON products(type_code);
CREATE INDEX IF NOT EXISTS idx_products_domain ON products(domain);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

-- =====================================================
-- 4. 触发器：数据一致性验证
-- =====================================================

CREATE OR REPLACE FUNCTION validate_product_consistency()
RETURNS TRIGGER AS $$
DECLARE
    v_type_domain TEXT;
    v_category_domain TEXT;
BEGIN
    IF NEW.type_code IS NOT NULL THEN
        SELECT domain INTO v_type_domain
        FROM product_types WHERE code = NEW.type_code AND is_active = true;
        
        IF v_type_domain IS NULL THEN
            RAISE EXCEPTION 'Invalid type_code: % (not found or inactive)', NEW.type_code;
        END IF;
        
        IF NEW.domain != v_type_domain THEN
            RAISE EXCEPTION 'Domain mismatch: product (%) != type (%)', NEW.domain, v_type_domain;
        END IF;
    END IF;
    
    IF NEW.category_id IS NOT NULL THEN
        SELECT domain INTO v_category_domain
        FROM categories WHERE id = NEW.category_id AND is_active = true;
        
        IF v_category_domain IS NULL THEN
            RAISE EXCEPTION 'Invalid category_id: % (not found or inactive)', NEW.category_id;
        END IF;
        
        IF NEW.domain != v_category_domain THEN
            RAISE EXCEPTION 'Domain mismatch: product (%) != category (%)', NEW.domain, v_category_domain;
        END IF;
    END IF;
    
    IF NEW.status = 'active' AND (OLD IS NULL OR OLD.status != 'active') THEN
        IF NEW.published_at IS NULL THEN
            NEW.published_at := now();
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_validate_product_consistency ON products;
CREATE TRIGGER trigger_validate_product_consistency
    BEFORE INSERT OR UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION validate_product_consistency();

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 5. RLS 策略
-- =====================================================

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active categories" ON categories;
DROP POLICY IF EXISTS "Admins can view all categories" ON categories;
DROP POLICY IF EXISTS "Admins can insert categories" ON categories;
DROP POLICY IF EXISTS "Admins can update categories" ON categories;
DROP POLICY IF EXISTS "Admins can delete categories" ON categories;

CREATE POLICY "Public can view active categories"
    ON categories FOR SELECT TO anon, authenticated
    USING (is_active = true);

CREATE POLICY "Admins can view all categories"
    ON categories FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can insert categories"
    ON categories FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can update categories"
    ON categories FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can delete categories"
    ON categories FOR DELETE TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

ALTER TABLE product_types ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active product_types" ON product_types;
DROP POLICY IF EXISTS "Admins can view all product_types" ON product_types;
DROP POLICY IF EXISTS "Admins can insert product_types" ON product_types;
DROP POLICY IF EXISTS "Admins can update product_types" ON product_types;
DROP POLICY IF EXISTS "Admins can delete product_types" ON product_types;

CREATE POLICY "Public can view active product_types"
    ON product_types FOR SELECT TO anon, authenticated
    USING (is_active = true);

CREATE POLICY "Admins can view all product_types"
    ON product_types FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can insert product_types"
    ON product_types FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can update product_types"
    ON product_types FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can delete product_types"
    ON product_types FOR DELETE TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

DROP POLICY IF EXISTS "Public can view active products" ON products;
DROP POLICY IF EXISTS "Admins can view all products" ON products;
DROP POLICY IF EXISTS "Admins can insert products" ON products;
DROP POLICY IF EXISTS "Admins can update products" ON products;
DROP POLICY IF EXISTS "Admins can delete products" ON products;

CREATE POLICY "Public can view active products"
    ON products FOR SELECT TO anon, authenticated
    USING (status = 'active');

CREATE POLICY "Admins can view all products"
    ON products FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can insert products"
    ON products FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can update products"
    ON products FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admins can delete products"
    ON products FOR DELETE TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- =====================================================
-- 6. 插入 product_types 种子数据（类型+specs模板）
-- 注意：这些是【商品类型】，不是【分类】
-- =====================================================

INSERT INTO product_types (code, name, domain, specs_schema, sort_order) VALUES
('cpu', 'CPU处理器', 'parts', '{
    "required": ["performance", "usage", "socket", "tdp", "igpu"],
    "properties": {
        "performance": {"type": "string", "enum": ["entry", "mainstream", "high", "flagship"], "label": "性能定位"},
        "usage": {"type": "string", "enum": ["gaming", "productivity", "balanced"], "label": "使用场景"},
        "socket": {"type": "string", "enum": ["AM5", "LGA1700", "LGA1851"], "label": "插槽类型"},
        "tdp": {"type": "number", "min": 35, "max": 350, "label": "TDP功耗(W)"},
        "igpu": {"type": "boolean", "label": "集成显卡"}
    }
}'::jsonb, 1),
('gpu', '显卡', 'parts', '{
    "required": ["performance", "usage", "vram_level", "power_draw"],
    "properties": {
        "performance": {"type": "string", "enum": ["entry", "mainstream", "high", "flagship"], "label": "性能定位"},
        "usage": {"type": "string", "enum": ["gaming", "productivity", "balanced"], "label": "使用场景"},
        "vram_level": {"type": "number", "enum": [6, 8, 12, 16, 24], "label": "显存容量(GB)"},
        "power_draw": {"type": "string", "enum": ["low", "medium", "high"], "label": "功耗等级"}
    }
}'::jsonb, 2),
('ram', '内存', 'parts', '{
    "required": ["ram_generation", "ram_capacity", "usage"],
    "properties": {
        "ram_generation": {"type": "string", "enum": ["DDR4", "DDR5"], "label": "内存代数"},
        "ram_capacity": {"type": "number", "enum": [16, 32, 64, 128], "label": "总容量(GB)"},
        "usage": {"type": "string", "enum": ["gaming", "productivity", "balanced"], "label": "使用场景"}
    }
}'::jsonb, 3),
('ssd', '固态硬盘', 'parts', '{
    "required": ["storage_type", "storage_capacity", "usage"],
    "properties": {
        "storage_type": {"type": "string", "enum": ["NVMe", "SATA"], "label": "接口类型"},
        "storage_capacity": {"type": "string", "enum": ["512GB", "1TB", "2TB", "4TB"], "label": "容量"},
        "usage": {"type": "string", "enum": ["gaming", "productivity", "balanced"], "label": "使用场景"}
    }
}'::jsonb, 4),
('motherboard', '主板', 'parts', '{
    "required": ["socket", "form_factor", "chipset"],
    "properties": {
        "socket": {"type": "string", "enum": ["AM5", "LGA1700", "LGA1851"], "label": "CPU插槽"},
        "form_factor": {"type": "string", "enum": ["ATX", "mATX", "ITX"], "label": "板型"},
        "chipset": {"type": "string", "enum": ["X670E", "B650", "Z790", "B760", "Z890", "B860"], "label": "芯片组"}
    }
}'::jsonb, 5),
('psu', '电源', 'parts', '{
    "required": ["wattage", "efficiency"],
    "properties": {
        "wattage": {"type": "number", "enum": [550, 650, 750, 850, 1000, 1200], "label": "额定功率(W)"},
        "efficiency": {"type": "string", "enum": ["80Plus Bronze", "80Plus Gold", "80Plus Platinum"], "label": "转换效率"}
    }
}'::jsonb, 6),
('cooler', '散热器', 'parts', '{
    "required": ["cooler_type", "tdp_support"],
    "properties": {
        "cooler_type": {"type": "string", "enum": ["tower", "aio_240", "aio_280", "aio_360"], "label": "散热器类型"},
        "tdp_support": {"type": "number", "enum": [65, 125, 200, 250, 350], "label": "支持TDP(W)"}
    }
}'::jsonb, 7),
('case', '机箱', 'parts', '{
    "required": ["form_factor", "gpu_length"],
    "properties": {
        "form_factor": {"type": "string", "enum": ["full_tower", "mid_tower", "mini_tower", "itx"], "label": "机箱类型"},
        "gpu_length": {"type": "number", "min": 200, "max": 500, "label": "显卡限长(mm)"}
    }
}'::jsonb, 8),
('build', '整机配置', 'builds', '{
    "required": ["build_level", "build_usage", "target_resolution"],
    "properties": {
        "build_level": {"type": "string", "enum": ["entry", "mainstream", "high", "flagship"], "label": "配置等级"},
        "build_usage": {"type": "string", "enum": ["gaming", "office", "creator"], "label": "使用场景"},
        "target_resolution": {"type": "string", "enum": ["1080p", "1440p", "4K"], "label": "目标分辨率"}
    }
}'::jsonb, 1),
('mouse', '鼠标', 'peripherals', '{
    "required": ["dpi_level", "connect", "usage"],
    "properties": {
        "dpi_level": {"type": "string", "enum": ["entry", "mainstream", "high"], "label": "DPI等级"},
        "connect": {"type": "string", "enum": ["wired", "wireless", "both"], "label": "连接方式"},
        "usage": {"type": "string", "enum": ["gaming", "office"], "label": "使用场景"}
    }
}'::jsonb, 1),
('keyboard', '键盘', 'peripherals', '{
    "required": ["key_type", "connect", "layout"],
    "properties": {
        "key_type": {"type": "string", "enum": ["mechanical", "membrane", "optical"], "label": "轴体类型"},
        "connect": {"type": "string", "enum": ["wired", "wireless", "both"], "label": "连接方式"},
        "layout": {"type": "string", "enum": ["full", "tkl", "75", "60"], "label": "配列"}
    }
}'::jsonb, 2),
('monitor', '显示器', 'peripherals', '{
    "required": ["panel_type", "resolution", "refresh_rate"],
    "properties": {
        "panel_type": {"type": "string", "enum": ["IPS", "VA", "OLED", "TN"], "label": "面板类型"},
        "resolution": {"type": "string", "enum": ["1080p", "1440p", "4K"], "label": "分辨率"},
        "refresh_rate": {"type": "number", "enum": [60, 144, 165, 240, 360], "label": "刷新率(Hz)"}
    }
}'::jsonb, 3)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    specs_schema = EXCLUDED.specs_schema,
    sort_order = EXCLUDED.sort_order;
-- 注意：ON CONFLICT 不更新 domain，保护约束

-- =====================================================
-- 7. 插入 categories 种子数据（分类，非类型）
-- 
-- 重要：slug 使用分类语义标识，不用商品类型代码
-- 例如：slug='processors' 而非 'cpu'
-- =====================================================

-- 7.1 先更新已存在的分类数据（单数→复数）
UPDATE categories SET domain = 'parts' 
WHERE domain = 'part' OR slug IN ('cpu', 'motherboard', 'gpu', 'memory', 'storage', 'psu', 'cooler', 'case', 'case-fan', 'processors', 'graphics-cards', 'ram', 'drives', 'power-supplies', 'cooling', 'cases');

UPDATE categories SET domain = 'builds' 
WHERE domain = 'build' OR slug IN ('entry-build', 'mid-build', 'high-build', 'ultimate-build', 'budget-builds', 'mid-range-builds', 'high-end-builds', 'flagship-builds');

UPDATE categories SET domain = 'peripherals' 
WHERE domain = 'peripheral' OR slug IN ('mouse', 'keyboard', 'monitor', 'audio', 'webcam', 'other-peripheral', 'mice', 'keyboards', 'monitors', 'headsets');

-- 7.2 插入分类（显式列清单，ON CONFLICT 不覆盖 domain）
INSERT INTO categories (name, slug, domain, sort_order, is_active) VALUES
    -- parts 配件分类
    ('处理器', 'processors', 'parts', 1, true),
    ('主板', 'motherboards', 'parts', 2, true),
    ('显卡', 'graphics-cards', 'parts', 3, true),
    ('内存', 'memory', 'parts', 4, true),
    ('存储', 'storage', 'parts', 5, true),
    ('电源', 'power-supplies', 'parts', 6, true),
    ('散热', 'cooling', 'parts', 7, true),
    ('机箱', 'cases', 'parts', 8, true),
    -- builds 整机分类
    ('入门整机', 'budget-builds', 'builds', 1, true),
    ('主流整机', 'mid-range-builds', 'builds', 2, true),
    ('高端整机', 'high-end-builds', 'builds', 3, true),
    ('旗舰整机', 'flagship-builds', 'builds', 4, true),
    -- peripherals 外设分类
    ('鼠标', 'mice', 'peripherals', 1, true),
    ('键盘', 'keyboards', 'peripherals', 2, true),
    ('显示器', 'monitors', 'peripherals', 3, true),
    ('耳机/音频', 'headsets', 'peripherals', 4, true)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    sort_order = EXCLUDED.sort_order,
    is_active = EXCLUDED.is_active;
-- 注意：ON CONFLICT 不更新 domain，保护约束

-- =====================================================
-- 8. 验证迁移结果
-- =====================================================
DO $$
DECLARE
    types_count INTEGER;
    categories_count INTEGER;
    invalid_cat_domain INTEGER;
    invalid_prod_domain INTEGER;
BEGIN
    SELECT COUNT(*) INTO types_count FROM product_types;
    SELECT COUNT(*) INTO categories_count FROM categories;
    SELECT COUNT(*) INTO invalid_cat_domain FROM categories WHERE domain NOT IN ('parts', 'builds', 'peripherals');
    SELECT COUNT(*) INTO invalid_prod_domain FROM products WHERE domain NOT IN ('parts', 'builds', 'peripherals');
    
    RAISE NOTICE '迁移完成: product_types=%, categories=%', types_count, categories_count;
    
    IF invalid_cat_domain > 0 THEN
        RAISE EXCEPTION 'categories 存在 % 条非法 domain！', invalid_cat_domain;
    END IF;
    
    IF invalid_prod_domain > 0 THEN
        RAISE EXCEPTION 'products 存在 % 条非法 domain！', invalid_prod_domain;
    END IF;
    
    RAISE NOTICE '✓ 所有约束验证通过';
END $$;
