-- Backfill AI fields on existing products table
-- Safe to rerun; it avoids overriding non-empty columns whenever possible.

BEGIN;

-- 1) component_type by type_code/domain first (high confidence)
UPDATE products
SET component_type = CASE
  WHEN lower(type_code) = 'cpu' THEN 'CPU'
  WHEN lower(type_code) = 'gpu' THEN 'GPU'
  WHEN lower(type_code) IN ('motherboard', 'mb') THEN 'Motherboard'
  WHEN lower(type_code) IN ('ram', 'memory') THEN 'RAM'
  WHEN lower(type_code) IN ('ssd', 'storage', 'hdd') THEN 'Storage'
  WHEN lower(type_code) IN ('psu', 'power-supply', 'power_supplies') THEN 'PSU'
  WHEN lower(type_code) IN ('case', 'chassis') THEN 'Case'
  WHEN lower(type_code) IN ('cooler', 'cpu-cooler') THEN 'CPU Cooler'
  WHEN lower(type_code) = 'monitor' THEN 'Monitor'
  WHEN lower(type_code) = 'build' THEN 'Build'
  ELSE component_type
END
WHERE component_type IS NULL;

UPDATE products
SET component_type = CASE
  WHEN lower(domain) IN ('build', 'builds') THEN 'Build'
  WHEN lower(domain) IN ('peripheral', 'peripherals') THEN 'Peripheral'
  ELSE component_type
END
WHERE component_type IS NULL;

-- 2) fallback keyword inference for component_type (name/subtitle/description)
UPDATE products
SET component_type = 'GPU'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(rtx|gtx|geforce|radeon|\\brx\\s?[0-9]{4}\\b|\\barc\\b)';

UPDATE products
SET component_type = 'CPU'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(ryzen|threadripper|intel core|\\bcore i[3579]\\b|pentium|celeron)';

UPDATE products
SET component_type = 'Motherboard'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(motherboard|mainboard|chipset|x670|x870|b650|b760|z790|z890)';

UPDATE products
SET component_type = 'RAM'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(ddr4|ddr5|ram kit|memory kit|udimm|sodimm)';

UPDATE products
SET component_type = 'Storage'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(ssd|nvme|m\\.2|pcie 4\\.0|pcie 5\\.0|sata ssd|\\b[0-9]{1,2}tb\\b)';

UPDATE products
SET component_type = 'PSU'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(psu|power supply|80\\+|atx3\\.0|atx 3\\.0|\\b[0-9]{3,4}w\\b)';

UPDATE products
SET component_type = 'Case'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(case|chassis|mid tower|full tower|mini-itx case)';

UPDATE products
SET component_type = 'CPU Cooler'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(cooler|aio|liquid cooler|air cooler|radiator)';

UPDATE products
SET component_type = 'Monitor'
WHERE component_type IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(monitor|\\bips\\b|\\boled\\b|\\b144hz\\b|\\b240hz\\b|\\b4k\\b)';

-- 3) specs jsonb -> columns (only backfill null)
UPDATE products
SET
  socket       = COALESCE(socket, NULLIF(specs->>'socket', ''), NULLIF(specs->>'cpu_socket', '')),
  chipset      = COALESCE(chipset, NULLIF(specs->>'chipset', ''), NULLIF(specs->>'mb_chipset', '')),
  ram_type     = COALESCE(ram_type, NULLIF(specs->>'ram_type', ''), NULLIF(specs->>'memory_type', ''), NULLIF(specs->>'ddr', '')),
  form_factor  = COALESCE(form_factor, NULLIF(specs->>'form_factor', ''), NULLIF(specs->>'size', '')),
  pcie_version = COALESCE(pcie_version, NULLIF(specs->>'pcie_version', ''), NULLIF(specs->>'pcie', '')),
  ram_speed    = COALESCE(ram_speed, NULLIF(regexp_replace(COALESCE(specs->>'ram_speed', specs->>'memory_speed', specs->>'speed_mhz', ''), '[^0-9]', '', 'g'), '')::INT),
  capacity_gb  = COALESCE(capacity_gb, NULLIF(regexp_replace(COALESCE(specs->>'capacity_gb', specs->>'capacity', specs->>'size_gb', ''), '[^0-9]', '', 'g'), '')::INT),
  vram_gb      = COALESCE(vram_gb, NULLIF(regexp_replace(COALESCE(specs->>'vram_gb', specs->>'vram', ''), '[^0-9]', '', 'g'), '')::INT),
  tdp          = COALESCE(tdp, NULLIF(regexp_replace(COALESCE(specs->>'tdp', specs->>'power_draw_w', ''), '[^0-9]', '', 'g'), '')::INT),
  psu_wattage  = COALESCE(psu_wattage, NULLIF(regexp_replace(COALESCE(specs->>'psu_wattage', specs->>'wattage', specs->>'power_w', ''), '[^0-9]', '', 'g'), '')::INT)
WHERE specs IS NOT NULL;

-- 4) text inference for key hardware fields when still null
UPDATE products
SET socket = 'AM5'
WHERE socket IS NULL AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\bam5\\b';

UPDATE products
SET socket = 'LGA1700'
WHERE socket IS NULL AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\blga\\s?1700\\b';

UPDATE products
SET socket = 'LGA1851'
WHERE socket IS NULL AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\blga\\s?1851\\b';

UPDATE products
SET ram_type = 'DDR5'
WHERE ram_type IS NULL AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\bddr5\\b';

UPDATE products
SET ram_type = 'DDR4'
WHERE ram_type IS NULL AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\bddr4\\b';

UPDATE products
SET chipset = upper((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\\b(x870e?|x670e?|b650e?|b760|z790|z890|h610|a620)\\b'))[1])
WHERE chipset IS NULL
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\b(x870e?|x670e?|b650e?|b760|z790|z890|h610|a620)\\b';

UPDATE products
SET ram_speed = ((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\\b(4[0-9]{3}|5[0-9]{3}|6[0-9]{3}|7[0-9]{3}|8[0-9]{3})\\b'))[1])::INT
WHERE ram_speed IS NULL
  AND component_type = 'RAM'
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\b(4[0-9]{3}|5[0-9]{3}|6[0-9]{3}|7[0-9]{3}|8[0-9]{3})\\b';

UPDATE products
SET psu_wattage = ((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\\b([0-9]{3,4})\\s*w\\b'))[1])::INT
WHERE psu_wattage IS NULL
  AND component_type = 'PSU'
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\b([0-9]{3,4})\\s*w\\b';

UPDATE products
SET vram_gb = ((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\\b(6|8|10|12|16|20|24)\\s*gb\\b'))[1])::INT
WHERE vram_gb IS NULL
  AND component_type = 'GPU'
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\b(6|8|10|12|16|20|24)\\s*gb\\b';

UPDATE products
SET capacity_gb = ((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\\b([0-9]{1,2})\\s*tb\\b'))[1])::INT * 1000
WHERE capacity_gb IS NULL
  AND component_type = 'Storage'
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\b([0-9]{1,2})\\s*tb\\b';

UPDATE products
SET capacity_gb = ((regexp_match(concat_ws(' ', lower(name), lower(subtitle), lower(description)), '\\b([0-9]{1,3})\\s*gb\\b'))[1])::INT
WHERE capacity_gb IS NULL
  AND component_type IN ('RAM', 'Storage')
  AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '\\b([0-9]{1,3})\\s*gb\\b';

-- 5) freshness / source / score bootstrap
UPDATE products
SET
  price_last_updated = COALESCE(price_last_updated, now()),
  price_source = COALESCE(price_source, 'internal');

UPDATE products
SET
  is_deprecated = CASE
    WHEN concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(gtx\\s?(9|10)[0-9]{2}|rtx\\s?20[0-9]{2}|ryzen\\s[35]\\s[12][0-9]{3}|core i[3579]-[67][0-9]{3}|ddr3|lga\\s?1151)'
      THEN true
    ELSE COALESCE(is_deprecated, false)
  END,
  is_latest = CASE
    WHEN concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(ryzen\\s(7|9)\\s9[0-9]{3}|ryzen\\s[3579]\\s7[0-9]{3}|core\\s(ultra|i[3579]-1[34][0-9]{3})|rtx\\s?50[0-9]{2}|rx\\s?(7|8|9)[0-9]{3}|ddr5|x870|z890|z790|b650|b760)'
      THEN true
    WHEN concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(gtx\\s?(9|10)[0-9]{2}|rtx\\s?20[0-9]{2}|ryzen\\s[35]\\s[12][0-9]{3}|core i[3579]-[67][0-9]{3}|ddr3|lga\\s?1151)'
      THEN false
    ELSE COALESCE(is_latest, true)
  END;

UPDATE products
SET performance_score = CASE
  WHEN performance_score IS NOT NULL THEN performance_score
  WHEN component_type = 'CPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ 'x3d' THEN 95
  WHEN component_type = 'CPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(ryzen 9|core i9)' THEN 90
  WHEN component_type = 'CPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(ryzen 7|core i7)' THEN 80
  WHEN component_type = 'CPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(ryzen 5|core i5)' THEN 68
  WHEN component_type = 'GPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(rtx\\s?5090|rtx\\s?4090)' THEN 98
  WHEN component_type = 'GPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(rtx\\s?5080|rtx\\s?4080|rx\\s?7900)' THEN 90
  WHEN component_type = 'GPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(rtx\\s?5070|rtx\\s?4070|rx\\s?7800)' THEN 80
  WHEN component_type = 'GPU' AND concat_ws(' ', lower(name), lower(subtitle), lower(description)) ~ '(rtx\\s?5060|rtx\\s?4060|rx\\s?7700|rx\\s?7600)' THEN 68
  WHEN component_type = 'Motherboard' THEN 70
  WHEN component_type = 'RAM' THEN 65
  WHEN component_type = 'Storage' THEN 68
  WHEN component_type = 'PSU' THEN 62
  ELSE 55
END;

UPDATE products
SET benchmark_score = COALESCE(benchmark_score, performance_score * 100)
WHERE performance_score IS NOT NULL;

UPDATE products
SET value_score = ROUND((performance_score::NUMERIC / NULLIF(price_current, 0)::NUMERIC), 4)
WHERE performance_score IS NOT NULL
  AND price_current IS NOT NULL
  AND price_current > 0;

COMMIT;
