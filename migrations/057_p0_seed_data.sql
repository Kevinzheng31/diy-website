-- =====================================================
-- 057_p0_seed_data.sql
-- P0: 种子数据 - CPU/GPU/RAM/SSD/外设/整机各>=2条
-- 
-- 注意：
-- 1. type_code 对应 product_types.code（如 cpu, gpu）
-- 2. category_id 对应 categories.slug（如 processors, graphics-cards）
-- 3. 分类与类型是分离的概念
-- =====================================================

DO $$
DECLARE
    v_cat_processors UUID;
    v_cat_graphics UUID;
    v_cat_memory UUID;
    v_cat_storage UUID;
    v_cat_mice UUID;
    v_cat_keyboards UUID;
    v_cat_budget_builds UUID;
    v_cat_high_builds UUID;
BEGIN
    -- 获取分类ID（使用新的分类 slug）
    SELECT id INTO v_cat_processors FROM categories WHERE slug = 'processors' LIMIT 1;
    SELECT id INTO v_cat_graphics FROM categories WHERE slug = 'graphics-cards' LIMIT 1;
    SELECT id INTO v_cat_memory FROM categories WHERE slug = 'memory' LIMIT 1;
    SELECT id INTO v_cat_storage FROM categories WHERE slug = 'storage' LIMIT 1;
    SELECT id INTO v_cat_mice FROM categories WHERE slug = 'mice' LIMIT 1;
    SELECT id INTO v_cat_keyboards FROM categories WHERE slug = 'keyboards' LIMIT 1;
    SELECT id INTO v_cat_budget_builds FROM categories WHERE slug = 'budget-builds' LIMIT 1;
    SELECT id INTO v_cat_high_builds FROM categories WHERE slug = 'high-end-builds' LIMIT 1;

    -- 兼容旧 slug（如果新 slug 不存在）
    IF v_cat_processors IS NULL THEN
        SELECT id INTO v_cat_processors FROM categories WHERE slug = 'cpu' LIMIT 1;
    END IF;
    IF v_cat_graphics IS NULL THEN
        SELECT id INTO v_cat_graphics FROM categories WHERE slug = 'gpu' LIMIT 1;
    END IF;
    IF v_cat_mice IS NULL THEN
        SELECT id INTO v_cat_mice FROM categories WHERE slug = 'mouse' LIMIT 1;
    END IF;
    IF v_cat_keyboards IS NULL THEN
        SELECT id INTO v_cat_keyboards FROM categories WHERE slug = 'keyboard' LIMIT 1;
    END IF;
    IF v_cat_budget_builds IS NULL THEN
        SELECT id INTO v_cat_budget_builds FROM categories WHERE slug = 'entry-build' LIMIT 1;
    END IF;
    IF v_cat_high_builds IS NULL THEN
        SELECT id INTO v_cat_high_builds FROM categories WHERE slug = 'high-build' LIMIT 1;
    END IF;

    -- 检查必要分类是否存在
    IF v_cat_processors IS NULL OR v_cat_graphics IS NULL OR 
       v_cat_memory IS NULL OR v_cat_storage IS NULL THEN
        RAISE EXCEPTION '缺少必要的分类数据，请先执行 056.sql';
    END IF;

    -- =====================================================
    -- CPU 商品（2条）
    -- type_code = 'cpu' (来自 product_types)
    -- category_id = processors 分类
    -- =====================================================
    INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs)
    VALUES
    (
        'AMD Ryzen 5 7600X',
        '6核12线程 游戏神器',
        'AMD',
        'parts',
        'cpu',
        v_cat_processors,
        1499,
        1799,
        50,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=400", "alt": "AMD Ryzen 5 7600X", "sort_order": 0}]'::jsonb,
        '{"performance": "mainstream", "usage": "gaming", "socket": "AM5", "tdp": 105, "igpu": false}'::jsonb
    ),
    (
        'Intel Core i7-14700K',
        '20核28线程 生产力怪兽',
        'Intel',
        'parts',
        'cpu',
        v_cat_processors,
        2999,
        3299,
        30,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1555617981-dac3880eac6e?w=400", "alt": "Intel Core i7-14700K", "sort_order": 0}]'::jsonb,
        '{"performance": "high", "usage": "productivity", "socket": "LGA1700", "tdp": 253, "igpu": true}'::jsonb
    )
    ON CONFLICT DO NOTHING;

    -- =====================================================
    -- GPU 商品（2条）
    -- type_code = 'gpu' (来自 product_types)
    -- category_id = graphics-cards 分类
    -- =====================================================
    INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs)
    VALUES
    (
        'NVIDIA GeForce RTX 4070',
        '12GB GDDR6X 光追游戏卡',
        'NVIDIA',
        'parts',
        'gpu',
        v_cat_graphics,
        4299,
        4599,
        25,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=400", "alt": "RTX 4070", "sort_order": 0}]'::jsonb,
        '{"performance": "high", "usage": "gaming", "vram_level": 12, "power_draw": "medium"}'::jsonb
    ),
    (
        'AMD Radeon RX 7600',
        '8GB GDDR6 高性价比之选',
        'AMD',
        'parts',
        'gpu',
        v_cat_graphics,
        2099,
        2299,
        40,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400", "alt": "RX 7600", "sort_order": 0}]'::jsonb,
        '{"performance": "mainstream", "usage": "gaming", "vram_level": 8, "power_draw": "low"}'::jsonb
    )
    ON CONFLICT DO NOTHING;

    -- =====================================================
    -- RAM 商品（2条）
    -- type_code = 'ram'
    -- category_id = memory 分类
    -- =====================================================
    INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs)
    VALUES
    (
        '芝奇幻锋戟 DDR5 32GB套装',
        '6000MHz CL30 双通道',
        'G.Skill',
        'parts',
        'ram',
        v_cat_memory,
        899,
        999,
        60,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1562976540-1502c2145186?w=400", "alt": "G.Skill DDR5 32GB", "sort_order": 0}]'::jsonb,
        '{"ram_generation": "DDR5", "ram_capacity": 32, "usage": "gaming"}'::jsonb
    ),
    (
        '金士顿骇客神条 DDR4 16GB',
        '3200MHz CL16 入门之选',
        'Kingston',
        'parts',
        'ram',
        v_cat_memory,
        299,
        359,
        100,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1541029071515-84cc54f84dc5?w=400", "alt": "Kingston DDR4 16GB", "sort_order": 0}]'::jsonb,
        '{"ram_generation": "DDR4", "ram_capacity": 16, "usage": "balanced"}'::jsonb
    )
    ON CONFLICT DO NOTHING;

    -- =====================================================
    -- SSD 商品（2条）
    -- type_code = 'ssd'
    -- category_id = storage 分类
    -- =====================================================
    INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs)
    VALUES
    (
        '三星 990 PRO 1TB',
        'PCIe 4.0 旗舰级NVMe固态',
        'Samsung',
        'parts',
        'ssd',
        v_cat_storage,
        799,
        899,
        45,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=400", "alt": "Samsung 990 PRO", "sort_order": 0}]'::jsonb,
        '{"storage_type": "NVMe", "storage_capacity": "1TB", "usage": "gaming"}'::jsonb
    ),
    (
        '西部数据 SN770 2TB',
        '高性价比大容量NVMe',
        'Western Digital',
        'parts',
        'ssd',
        v_cat_storage,
        999,
        1199,
        35,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1628557044797-f21a177c37ec?w=400", "alt": "WD SN770 2TB", "sort_order": 0}]'::jsonb,
        '{"storage_type": "NVMe", "storage_capacity": "2TB", "usage": "productivity"}'::jsonb
    )
    ON CONFLICT DO NOTHING;

    -- =====================================================
    -- 外设 - 鼠标（2条）
    -- type_code = 'mouse'
    -- category_id = mice 分类
    -- =====================================================
    INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs)
    VALUES
    (
        '罗技 G Pro X Superlight 2',
        '60g超轻 电竞无线鼠标',
        'Logitech',
        'peripherals',
        'mouse',
        v_cat_mice,
        1099,
        1199,
        30,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1527814050087-3793815479db?w=400", "alt": "Logitech G Pro X Superlight 2", "sort_order": 0}]'::jsonb,
        '{"dpi_level": "high", "connect": "wireless", "usage": "gaming"}'::jsonb
    ),
    (
        '雷蛇 DeathAdder V3',
        '经典人体工学 有线电竞鼠标',
        'Razer',
        'peripherals',
        'mouse',
        v_cat_mice,
        499,
        599,
        50,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=400", "alt": "Razer DeathAdder V3", "sort_order": 0}]'::jsonb,
        '{"dpi_level": "mainstream", "connect": "wired", "usage": "gaming"}'::jsonb
    )
    ON CONFLICT DO NOTHING;

    -- =====================================================
    -- 外设 - 键盘（2条）
    -- type_code = 'keyboard'
    -- category_id = keyboards 分类
    -- =====================================================
    INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs)
    VALUES
    (
        'Wooting 60HE',
        '磁轴快速触发 电竞神器',
        'Wooting',
        'peripherals',
        'keyboard',
        v_cat_keyboards,
        1599,
        1699,
        15,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1595225476474-87563907a212?w=400", "alt": "Wooting 60HE", "sort_order": 0}]'::jsonb,
        '{"key_type": "optical", "connect": "wired", "layout": "60"}'::jsonb
    ),
    (
        '樱桃 MX Board 3.0S',
        '德国原厂Cherry轴 办公利器',
        'Cherry',
        'peripherals',
        'keyboard',
        v_cat_keyboards,
        699,
        799,
        40,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400", "alt": "Cherry MX Board 3.0S", "sort_order": 0}]'::jsonb,
        '{"key_type": "mechanical", "connect": "wired", "layout": "full"}'::jsonb
    )
    ON CONFLICT DO NOTHING;

    -- =====================================================
    -- 整机配置（2条）
    -- type_code = 'build'
    -- category_id = budget-builds / high-end-builds 分类
    -- =====================================================
    INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs, description)
    VALUES
    (
        '入门游戏主机 i5-12400F + RTX 4060',
        '1080p高画质游戏 性价比之选',
        'DIY定制',
        'builds',
        'build',
        v_cat_budget_builds,
        4999,
        5499,
        10,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=400", "alt": "入门游戏主机", "sort_order": 0}]'::jsonb,
        '{"build_level": "entry", "build_usage": "gaming", "target_resolution": "1080p"}'::jsonb,
        '配置清单：Intel i5-12400F / RTX 4060 8GB / 16GB DDR4 / 500GB NVMe SSD / 550W电源'
    ),
    (
        '高端创作工作站 i9-14900K + RTX 4080',
        '4K视频剪辑 3D渲染利器',
        'DIY定制',
        'builds',
        'build',
        v_cat_high_builds,
        19999,
        21999,
        5,
        'active',
        '[{"url": "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=400", "alt": "高端创作工作站", "sort_order": 0}]'::jsonb,
        '{"build_level": "high", "build_usage": "creator", "target_resolution": "4K"}'::jsonb,
        '配置清单：Intel i9-14900K / RTX 4080 16GB / 64GB DDR5 / 2TB NVMe SSD / 1000W电源 / 360水冷'
    )
    ON CONFLICT DO NOTHING;

    RAISE NOTICE '✓ 种子数据插入完成';
END $$;

-- =====================================================
-- 验证插入结果
-- =====================================================
SELECT '=== 统计 ===' AS section;
SELECT 'product_types' AS table_name, COUNT(*) AS count FROM product_types
UNION ALL
SELECT 'categories', COUNT(*) FROM categories
UNION ALL
SELECT 'products', COUNT(*) FROM products;

SELECT '=== 按 type_code 分组 ===' AS section;
SELECT type_code, COUNT(*) AS count 
FROM products 
WHERE type_code IS NOT NULL 
GROUP BY type_code 
ORDER BY type_code;

SELECT '=== 按 domain 分组 ===' AS section;
SELECT domain, COUNT(*) AS count 
FROM products 
GROUP BY domain 
ORDER BY domain;
