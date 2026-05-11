-- Ensure Motherboard and PSU exist for AI builder
-- 1) Auto classify by type_code/domain/keywords
-- 2) Force active + not deprecated for these categories
-- 3) Insert fallback test data if category still missing
-- 4) Verify counts

BEGIN;

-- classify by type_code/domain
UPDATE products
SET component_type = CASE
  WHEN lower(type_code) IN ('motherboard', 'mb', 'mainboard') THEN 'Motherboard'
  WHEN lower(type_code) IN ('psu', 'power-supply', 'power_supply', 'power-supplies') THEN 'PSU'
  WHEN lower(domain) IN ('build', 'builds') THEN COALESCE(component_type, 'Build')
  ELSE component_type
END
WHERE component_type IS NULL OR component_type NOT IN ('Motherboard', 'PSU');

-- fallback by text keywords
UPDATE products
SET component_type = 'Motherboard'
WHERE (component_type IS NULL OR component_type NOT IN ('Motherboard', 'PSU'))
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(b650|x670|x870|z790|z890|motherboard|主板)';

UPDATE products
SET component_type = 'PSU'
WHERE (component_type IS NULL OR component_type NOT IN ('Motherboard', 'PSU'))
  AND (
    concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(psu|power supply|电源|80\+|atx3\.0|atx 3\.0)'
    OR (
      concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\b(650|700|750|800|850|1000|1200)\s*w\b'
      AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(power|psu|电源)'
    )
  );

-- enforce active flags
UPDATE products
SET
  is_active = true,
  is_deprecated = false,
  price_last_updated = COALESCE(price_last_updated, now()),
  price_source = COALESCE(price_source, 'internal')
WHERE component_type IN ('Motherboard', 'PSU');

-- normalize key fields from text
UPDATE products
SET chipset = upper((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\b(x870e?|x670e?|b650e?|b760|z790|z890)\b'))[1])
WHERE component_type = 'Motherboard'
  AND chipset IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\b(x870e?|x670e?|b650e?|b760|z790|z890)\b';

UPDATE products
SET socket = CASE
  WHEN concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\bam5\b' THEN 'AM5'
  WHEN concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\blga\s?1700\b' THEN 'LGA1700'
  WHEN chipset IN ('B650', 'X670', 'X870', 'X670E', 'X870E', 'A620') THEN 'AM5'
  WHEN chipset IN ('Z790', 'Z890', 'B760') THEN 'LGA1700'
  ELSE socket
END
WHERE component_type = 'Motherboard';

UPDATE products
SET ram_type = COALESCE(ram_type, 'DDR5')
WHERE component_type = 'Motherboard'
  AND ram_type IS NULL;

UPDATE products
SET psu_wattage = ((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\b([0-9]{3,4})\s*w\b'))[1])::INT
WHERE component_type = 'PSU'
  AND psu_wattage IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\b([0-9]{3,4})\s*w\b';

DO $$
DECLARE
  mb_count INT;
  psu_count INT;
  mb_category UUID;
  psu_category UUID;
BEGIN
  SELECT COUNT(*) INTO mb_count FROM products WHERE component_type = 'Motherboard';
  SELECT COUNT(*) INTO psu_count FROM products WHERE component_type = 'PSU';

  IF mb_count = 0 THEN
    SELECT id INTO mb_category FROM categories
    WHERE lower(slug) IN ('motherboard', 'motherboards', 'mainboard')
    LIMIT 1;

    IF mb_category IS NULL THEN
      SELECT id INTO mb_category FROM categories
      WHERE lower(slug) LIKE '%board%' OR lower(slug) LIKE '%mother%'
      LIMIT 1;
    END IF;

    INSERT INTO products (
      name, brand, subtitle, description, category_id,
      domain, type_code, component_type,
      socket, chipset, ram_type, form_factor, pcie_version,
      performance_score, benchmark_score, value_score,
      price_current, price_original, stock, currency,
      is_active, is_latest, is_deprecated, price_last_updated, price_source, specs
    ) VALUES
    (
      'MSI B650 Gaming Plus WiFi', 'MSI', 'AM5 DDR5 主板', 'AI fallback motherboard seed', mb_category,
      'parts', 'motherboard', 'Motherboard',
      'AM5', 'B650', 'DDR5', 'ATX', 'PCIe 4.0',
      72, 7200, 72.0 / 189.0,
      189, 219, 100, 'USD',
      true, true, false, now(), 'internal', '{"socket":"AM5","chipset":"B650","ram_type":"DDR5","form_factor":"ATX"}'::jsonb
    ),
    (
      'ASUS TUF X670E-PLUS', 'ASUS', 'AM5 DDR5 主板', 'AI fallback motherboard seed', mb_category,
      'parts', 'motherboard', 'Motherboard',
      'AM5', 'X670', 'DDR5', 'ATX', 'PCIe 5.0',
      82, 8200, 82.0 / 289.0,
      289, 329, 60, 'USD',
      true, true, false, now(), 'internal', '{"socket":"AM5","chipset":"X670","ram_type":"DDR5","form_factor":"ATX"}'::jsonb
    ),
    (
      'Gigabyte Z790 AORUS Elite AX', 'Gigabyte', 'LGA1700 DDR5 主板', 'AI fallback motherboard seed', mb_category,
      'parts', 'motherboard', 'Motherboard',
      'LGA1700', 'Z790', 'DDR5', 'ATX', 'PCIe 5.0',
      79, 7900, 79.0 / 259.0,
      259, 299, 70, 'USD',
      true, true, false, now(), 'internal', '{"socket":"LGA1700","chipset":"Z790","ram_type":"DDR5","form_factor":"ATX"}'::jsonb
    );
  END IF;

  IF psu_count = 0 THEN
    SELECT id INTO psu_category FROM categories
    WHERE lower(slug) IN ('psu', 'power-supplies', 'power-supply')
    LIMIT 1;

    IF psu_category IS NULL THEN
      SELECT id INTO psu_category FROM categories
      WHERE lower(slug) LIKE '%power%' OR lower(slug) LIKE '%psu%'
      LIMIT 1;
    END IF;

    INSERT INTO products (
      name, brand, subtitle, description, category_id,
      domain, type_code, component_type,
      psu_wattage,
      performance_score, benchmark_score, value_score,
      price_current, price_original, stock, currency,
      is_active, is_latest, is_deprecated, price_last_updated, price_source, specs
    ) VALUES
    (
      'Corsair RM750e 750W', 'Corsair', '750W 80+ Gold PSU', 'AI fallback PSU seed', psu_category,
      'parts', 'psu', 'PSU',
      750,
      70, 7000, 70.0 / 109.0,
      109, 129, 100, 'USD',
      true, true, false, now(), 'internal', '{"psu_wattage":750,"efficiency":"80+ Gold"}'::jsonb
    ),
    (
      'Seasonic Focus GX-850 850W', 'Seasonic', '850W 80+ Gold PSU', 'AI fallback PSU seed', psu_category,
      'parts', 'psu', 'PSU',
      850,
      75, 7500, 75.0 / 129.0,
      129, 149, 90, 'USD',
      true, true, false, now(), 'internal', '{"psu_wattage":850,"efficiency":"80+ Gold"}'::jsonb
    ),
    (
      'MSI MPG A1000G 1000W', 'MSI', '1000W 80+ Gold PSU', 'AI fallback PSU seed', psu_category,
      'parts', 'psu', 'PSU',
      1000,
      80, 8000, 80.0 / 179.0,
      179, 209, 80, 'USD',
      true, true, false, now(), 'internal', '{"psu_wattage":1000,"efficiency":"80+ Gold"}'::jsonb
    );
  END IF;
END $$;

COMMIT;

-- verification
SELECT component_type, COUNT(*)
FROM products
GROUP BY component_type
ORDER BY component_type;
