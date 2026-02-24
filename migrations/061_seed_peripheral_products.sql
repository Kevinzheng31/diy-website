-- =====================================================
-- 061_seed_peripheral_products.sql
-- 新增外设产品：Monitor / Webcam / Headset / Mouse
-- 只新增数据，不修改已有产品
--
-- 执行方式：在 Supabase Dashboard → SQL Editor 中粘贴本文件内容并运行
-- 前置：需已执行 056_p0_product_domain_type_specs_system.sql（categories/product_types 存在）
-- =====================================================

-- 1. 确保 product_types 存在 webcam、headset（peripherals 域）
INSERT INTO product_types (code, name, domain, specs_schema, sort_order) VALUES
('webcam', '摄像头', 'peripherals', '{
  "required": ["resolution", "fps", "connect"],
  "properties": {
    "resolution": {"type": "string", "enum": ["1080p", "4K"], "label": "分辨率"},
    "fps": {"type": "number", "enum": [30, 60], "label": "帧率"},
    "connect": {"type": "string", "enum": ["USB", "USB-C"], "label": "连接方式"}
  }
}'::jsonb, 4),
('headset', '耳机', 'peripherals', '{
  "required": ["driver_size", "connect", "usage"],
  "properties": {
    "driver_size": {"type": "string", "label": "驱动单元"},
    "connect": {"type": "string", "enum": ["wired", "wireless", "both"], "label": "连接方式"},
    "usage": {"type": "string", "enum": ["gaming", "office"], "label": "使用场景"}
  }
}'::jsonb, 5)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  specs_schema = EXCLUDED.specs_schema,
  sort_order = EXCLUDED.sort_order;

-- 2. 确保 webcam 分类存在（056 只插入了 monitors/mice/keyboards/headsets）
INSERT INTO categories (name, slug, domain, sort_order, is_active)
SELECT '摄像头', 'webcam', 'peripherals', 5, true
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'webcam');

-- 3. 插入 8 个外设产品（category=peripheral，subcategory=monitor/webcam/headset/mouse）
DO $$
DECLARE
  v_cat_monitors UUID;
  v_cat_webcam UUID;
  v_cat_headsets UUID;
  v_cat_mice UUID;
BEGIN
  SELECT id INTO v_cat_monitors FROM categories WHERE slug = 'monitors' AND domain = 'peripherals' LIMIT 1;
  IF v_cat_monitors IS NULL THEN SELECT id INTO v_cat_monitors FROM categories WHERE slug = 'monitor' AND domain = 'peripherals' LIMIT 1; END IF;
  SELECT id INTO v_cat_webcam FROM categories WHERE slug = 'webcam' AND domain = 'peripherals' LIMIT 1;
  SELECT id INTO v_cat_headsets FROM categories WHERE slug = 'headsets' AND domain = 'peripherals' LIMIT 1;
  IF v_cat_headsets IS NULL THEN SELECT id INTO v_cat_headsets FROM categories WHERE slug = 'audio' AND domain = 'peripherals' LIMIT 1; END IF;
  SELECT id INTO v_cat_mice FROM categories WHERE slug = 'mice' AND domain = 'peripherals' LIMIT 1;
  IF v_cat_mice IS NULL THEN SELECT id INTO v_cat_mice FROM categories WHERE slug = 'mouse' AND domain = 'peripherals' LIMIT 1; END IF;

  IF v_cat_monitors IS NULL OR v_cat_webcam IS NULL OR v_cat_headsets IS NULL OR v_cat_mice IS NULL THEN
    RAISE EXCEPTION '缺少外设分类，请先执行 056.sql';
  END IF;

  -- Monitor
  INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs, description)
  VALUES
  ('ASUS ROG Swift OLED PG27UCDM', '27" 4K 240Hz OLED 电竞显示器', 'ASUS', 'peripherals', 'monitor', v_cat_monitors, 999, 999, 20, 'active',
   '[{"url": "https://dlcdnwebimgs.asus.com/files/media/global/product/2024/rog-swift-oled-pg27ucdm/hero.png", "alt": "ASUS ROG Swift OLED PG27UCDM", "sort_order": 0}]'::jsonb,
   '{"panel_type": "OLED", "resolution": "4K", "refresh_rate": 240, "size_inch": 27}'::jsonb,
   '27 英寸 4K 240Hz OLED 游戏显示器，0.03ms 响应，G-Sync 兼容。'),
  ('MSI MPG 321URX QD-OLED', '32" 4K 240Hz QD-OLED 显示器', 'MSI', 'peripherals', 'monitor', v_cat_monitors, 949, 949, 20, 'active',
   '[{"url": "https://asset.msi.com/resize/image/global/product/product_13.png62405b38c58d0f07fcef2367e8e9f770.png", "alt": "MSI MPG 321URX QD-OLED", "sort_order": 0}]'::jsonb,
   '{"panel_type": "OLED", "resolution": "4K", "refresh_rate": 240, "size_inch": 32}'::jsonb,
   '32 英寸 4K 240Hz QD-OLED，量子点技术，广色域。');

  -- Webcam
  INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs, description)
  VALUES
  ('Logitech MX Brio 4K', '4K 超清商务摄像头', 'Logitech', 'peripherals', 'webcam', v_cat_webcam, 199, 199, 20, 'active',
   '[{"url": "https://resource.logitech.com/w_692,c_lpad,ar_4:3,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/webcams/mx-brio/gallery/mx-brio-gallery-1.png", "alt": "Logitech MX Brio 4K", "sort_order": 0}]'::jsonb,
   '{"resolution": "4K", "fps": 60, "connect": "USB-C"}'::jsonb,
   '4K 60fps 超清画质，USB-C 即插即用，适合会议与直播。'),
  ('Elgato Facecam Pro', '4K 专业直播摄像头', 'Elgato', 'peripherals', 'webcam', v_cat_webcam, 299, 299, 20, 'active',
   '[{"url": "https://cdn.elgato.com/catalog/product/facecam-pro/facecam-pro-1.png", "alt": "Elgato Facecam Pro", "sort_order": 0}]'::jsonb,
   '{"resolution": "4K", "fps": 60, "connect": "USB-C"}'::jsonb,
   '4K 专业级直播摄像头，大传感器，低光表现优秀。');

  -- Headset
  INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs, description)
  VALUES
  ('Razer BlackShark V3 Pro', '电竞无线头戴耳机', 'Razer', 'peripherals', 'headset', v_cat_headsets, 199, 199, 20, 'active',
   '[{"url": "https://assets2.razerzone.com/images/blackshark-v3-pro/razer-blackshark-v3-pro-500x500.png", "alt": "Razer BlackShark V3 Pro", "sort_order": 0}]'::jsonb,
   '{"driver_size": "50mm", "connect": "wireless", "usage": "gaming"}'::jsonb,
   '50mm 驱动，THX 空间音效，无线 2.4GHz，续航约 24 小时。'),
  ('Logitech G Pro X 2 Lightspeed', '职业级无线游戏耳机', 'Logitech', 'peripherals', 'headset', v_cat_headsets, 249, 249, 20, 'active',
   '[{"url": "https://resource.logitech.com/w_692,c_lpad,ar_4:3,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/headsets/g-pro-x-2-lightspeed/gallery/g-pro-x-2-lightspeed-gallery-1.png", "alt": "Logitech G Pro X 2 Lightspeed", "sort_order": 0}]'::jsonb,
   '{"driver_size": "50mm", "connect": "wireless", "usage": "gaming"}'::jsonb,
   '50mm 石墨烯驱动，LIGHTSPEED 无线，DTS Headphone:X 2.0。');

  -- Mouse
  INSERT INTO products (name, subtitle, brand, domain, type_code, category_id, price_current, price_original, stock, status, images, specs, description)
  VALUES
  ('Logitech G Pro X Superlight 2', '60g 超轻无线电竞鼠标', 'Logitech', 'peripherals', 'mouse', v_cat_mice, 159, 159, 20, 'active',
   '[{"url": "https://resource.logitech.com/w_692,c_lpad,ar_4:3,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/mice/g-pro-x-superlight-2/gallery/g-pro-x-superlight-2-gallery-1.png", "alt": "Logitech G Pro X Superlight 2", "sort_order": 0}]'::jsonb,
   '{"dpi_level": "high", "connect": "wireless", "usage": "gaming", "dpi_max": 32000}'::jsonb,
   '约 60g 超轻设计，HERO 2 传感器，LIGHTSPEED 无线。'),
  ('Razer Viper V3 Pro', '专业无线对称电竞鼠标', 'Razer', 'peripherals', 'mouse', v_cat_mice, 159, 159, 20, 'active',
   '[{"url": "https://assets2.razerzone.com/images/viper-v3-pro/razer-viper-v3-pro-500x500.png", "alt": "Razer Viper V3 Pro", "sort_order": 0}]'::jsonb,
   '{"dpi_level": "high", "connect": "wireless", "usage": "gaming", "dpi_max": 35000}'::jsonb,
   '对称造型，Focus Pro 35K 传感器，约 54g，适合 FPS。');

  RAISE NOTICE '✓ 外设产品插入完成（8 条）';
END $$;
