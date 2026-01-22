-- 重构：统一商品状态枚举为 ON_SALE, OFF_SALE, SOLD_OUT, SCHEDULED
-- 目标：彻底统一 products 和 super_deal_products 表的状态字段
-- 添加 scheduled_at 字段用于定时上架
-- 
-- 执行顺序：
-- 1. 添加scheduled_at字段
-- 2. 删除CHECK约束（如果存在）
-- 3. 完整清洗所有旧状态值
-- 4. 验证清洗结果
-- 5. 重新添加CHECK约束
-- 6. 创建触发器和函数

-- ==================================================
-- 第一部分：products 表
-- ==================================================

-- 步骤1：为 products 表添加 scheduled_at 字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- 步骤2：删除现有的 CHECK 约束（如果存在）
DO $$
BEGIN
  ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
  RAISE NOTICE '已删除 products 表的 status CHECK 约束（如果存在）';
EXCEPTION
  WHEN undefined_object THEN
    RAISE NOTICE 'products_status_check 约束不存在，跳过删除';
END $$;

-- 步骤3：完整清洗 products.status 的所有可能旧值
DO $$
DECLARE
  invalid_statuses TEXT[];
  cleaned_count INTEGER;
BEGIN
  -- 将所有可能的"上架"状态值转换为 ON_SALE（不区分大小写和空格）
  UPDATE products
  SET status = 'ON_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'on_shelf', 'on shelf', 'onshelf', 'on-shelf',
    'active', 'activated', 'enabled', 'enable',
    'true', 't', 'yes', 'y', '1',
    'available', 'live', 'published'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE '已转换 % 条上架状态为 ON_SALE', cleaned_count;

  -- 将所有可能的"下架"状态值转换为 OFF_SALE（不区分大小写和空格）
  UPDATE products
  SET status = 'OFF_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'off_shelf', 'off shelf', 'offshelf', 'off-shelf',
    'inactive', 'disabled', 'disable', 'deactivated',
    'false', 'f', 'no', 'n', '0',
    'hidden', 'archived', 'deleted', 'removed',
    'off', 'unavailable', 'unpublished'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE '已转换 % 条下架状态为 OFF_SALE', cleaned_count;

  -- 将 NULL 状态转换为 OFF_SALE
  UPDATE products
  SET status = 'OFF_SALE'
  WHERE status IS NULL;
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE '已转换 % 条 NULL 状态为 OFF_SALE', cleaned_count;
  END IF;

  -- 如果 status = 'ON_SALE' 且 stock <= 0，转换为 'SOLD_OUT'（售空）
  UPDATE products
  SET status = 'SOLD_OUT'
  WHERE status = 'ON_SALE' AND (stock IS NULL OR stock <= 0);
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE '已转换 % 条库存为0的上架商品为 SOLD_OUT', cleaned_count;
  END IF;

  -- 处理定时上架：如果 scheduled_at 不为空且在未来，转为 SCHEDULED
  UPDATE products
  SET status = 'SCHEDULED'
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at > NOW()
    AND status = 'ON_SALE';

  -- 处理定时上架到期：如果 scheduled_at 不为空且已过期，转为 ON_SALE 并清空 scheduled_at
  UPDATE products
  SET status = 'ON_SALE', scheduled_at = NULL
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at <= NOW()
    AND status = 'SCHEDULED';

  -- 最后安全处理：将任何不属于新枚举值的状态统一转换为 'OFF_SALE'
  UPDATE products
  SET status = 'OFF_SALE'
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE '已转换 % 条未知状态为 OFF_SALE', cleaned_count;
  END IF;

  -- 验证清洗结果：检查是否还有非法状态值
  SELECT ARRAY_AGG(DISTINCT status)
  INTO invalid_statuses
  FROM products
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');

  -- 如果存在非法状态值，抛出异常
  IF invalid_statuses IS NOT NULL AND array_length(invalid_statuses, 1) > 0 THEN
    RAISE EXCEPTION '清洗失败：products 表中仍存在非法状态值: %', array_to_string(invalid_statuses, ', ');
  END IF;

  RAISE NOTICE 'products 表状态清洗完成，所有状态已统一为 ON_SALE/OFF_SALE/SOLD_OUT/SCHEDULED';
END $$;

-- 步骤4：重新添加 CHECK 约束
DO $$
BEGIN
  ALTER TABLE products ADD CONSTRAINT products_status_check 
    CHECK (status IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED'));
  RAISE NOTICE '已重新添加 products 表的 status CHECK 约束';
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'products_status_check 约束已存在，跳过创建';
END $$;

-- ==================================================
-- 第二部分：super_deal_products 表
-- ==================================================

-- 步骤1：为 super_deal_products 表添加 scheduled_at 字段
ALTER TABLE super_deal_products
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- 步骤2：删除现有的 CHECK 约束（如果存在）
DO $$
BEGIN
  ALTER TABLE super_deal_products DROP CONSTRAINT IF EXISTS super_deal_products_status_check;
  RAISE NOTICE '已删除 super_deal_products 表的 status CHECK 约束（如果存在）';
EXCEPTION
  WHEN undefined_object THEN
    RAISE NOTICE 'super_deal_products_status_check 约束不存在，跳过删除';
END $$;

-- 步骤3：完整清洗 super_deal_products.status 的所有可能旧值
DO $$
DECLARE
  invalid_statuses TEXT[];
  cleaned_count INTEGER;
BEGIN
  -- 将所有可能的"上架"状态值转换为 ON_SALE（不区分大小写和空格）
  UPDATE super_deal_products
  SET status = 'ON_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'on_shelf', 'on shelf', 'onshelf', 'on-shelf',
    'active', 'activated', 'enabled', 'enable',
    'true', 't', 'yes', 'y', '1',
    'available', 'live', 'published'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE '已转换 % 条上架状态为 ON_SALE', cleaned_count;

  -- 将所有可能的"下架"状态值转换为 OFF_SALE（不区分大小写和空格）
  UPDATE super_deal_products
  SET status = 'OFF_SALE'
  WHERE LOWER(TRIM(BOTH ' ' FROM COALESCE(status, ''))) IN (
    'off_shelf', 'off shelf', 'offshelf', 'off-shelf',
    'inactive', 'disabled', 'disable', 'deactivated',
    'false', 'f', 'no', 'n', '0',
    'hidden', 'archived', 'deleted', 'removed',
    'off', 'unavailable', 'unpublished'
  );
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  RAISE NOTICE '已转换 % 条下架状态为 OFF_SALE', cleaned_count;

  -- 将 NULL 状态转换为 OFF_SALE
  UPDATE super_deal_products
  SET status = 'OFF_SALE'
  WHERE status IS NULL;
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE '已转换 % 条 NULL 状态为 OFF_SALE', cleaned_count;
  END IF;

  -- 如果 status = 'ON_SALE' 且 stock <= 0，转换为 'SOLD_OUT'（售空）
  UPDATE super_deal_products
  SET status = 'SOLD_OUT'
  WHERE status = 'ON_SALE' AND (stock IS NULL OR stock <= 0);
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE '已转换 % 条库存为0的上架商品为 SOLD_OUT', cleaned_count;
  END IF;

  -- 处理定时上架：如果 scheduled_at 不为空且在未来，转为 SCHEDULED
  UPDATE super_deal_products
  SET status = 'SCHEDULED'
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at > NOW()
    AND status = 'ON_SALE';

  -- 处理定时上架到期：如果 scheduled_at 不为空且已过期，转为 ON_SALE 并清空 scheduled_at
  UPDATE super_deal_products
  SET status = 'ON_SALE', scheduled_at = NULL
  WHERE scheduled_at IS NOT NULL 
    AND scheduled_at <= NOW()
    AND status = 'SCHEDULED';

  -- 最后安全处理：将任何不属于新枚举值的状态统一转换为 'OFF_SALE'
  UPDATE super_deal_products
  SET status = 'OFF_SALE'
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  IF cleaned_count > 0 THEN
    RAISE NOTICE '已转换 % 条未知状态为 OFF_SALE', cleaned_count;
  END IF;

  -- 验证清洗结果：检查是否还有非法状态值
  SELECT ARRAY_AGG(DISTINCT status)
  INTO invalid_statuses
  FROM super_deal_products
  WHERE status IS NULL OR status NOT IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED');

  -- 如果存在非法状态值，抛出异常
  IF invalid_statuses IS NOT NULL AND array_length(invalid_statuses, 1) > 0 THEN
    RAISE EXCEPTION '清洗失败：super_deal_products 表中仍存在非法状态值: %', array_to_string(invalid_statuses, ', ');
  END IF;

  RAISE NOTICE 'super_deal_products 表状态清洗完成，所有状态已统一为 ON_SALE/OFF_SALE/SOLD_OUT/SCHEDULED';
END $$;

-- 步骤4：重新添加 CHECK 约束
DO $$
BEGIN
  ALTER TABLE super_deal_products ADD CONSTRAINT super_deal_products_status_check 
    CHECK (status IN ('ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED'));
  RAISE NOTICE '已重新添加 super_deal_products 表的 status CHECK 约束';
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'super_deal_products_status_check 约束已存在，跳过创建';
END $$;

-- ==================================================
-- 第三部分：添加注释
-- ==================================================
COMMENT ON COLUMN products.status IS '商品状态：ON_SALE(上架), OFF_SALE(下架), SOLD_OUT(售空), SCHEDULED(定时上架)';
COMMENT ON COLUMN products.scheduled_at IS '定时上架时间（仅当 status = SCHEDULED 时使用）';
COMMENT ON COLUMN super_deal_products.status IS '商品状态：ON_SALE(上架), OFF_SALE(下架), SOLD_OUT(售空), SCHEDULED(定时上架)';
COMMENT ON COLUMN super_deal_products.scheduled_at IS '定时上架时间（仅当 status = SCHEDULED 时使用）';

-- ==================================================
-- 第四部分：创建触发器函数，自动将库存为0的上架商品转为售空
-- ==================================================
CREATE OR REPLACE FUNCTION auto_update_product_status_on_stock_change()
RETURNS TRIGGER AS $$
BEGIN
  -- 当库存变为0或负数时，如果状态是ON_SALE，自动转为SOLD_OUT
  -- 注意：不要修改 OFF_SALE 和 SCHEDULED 状态
  IF NEW.stock <= 0 AND NEW.status = 'ON_SALE' THEN
    NEW.status := 'SOLD_OUT';
  END IF;
  
  -- 当库存恢复为正数时，如果状态是SOLD_OUT，自动转为ON_SALE
  -- 注意：不要修改 OFF_SALE 和 SCHEDULED 状态
  IF NEW.stock > 0 AND NEW.status = 'SOLD_OUT' THEN
    NEW.status := 'ON_SALE';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为 products 表创建触发器
DROP TRIGGER IF EXISTS trigger_auto_update_product_status ON products;
CREATE TRIGGER trigger_auto_update_product_status
  BEFORE UPDATE ON products
  FOR EACH ROW
  WHEN (OLD.stock IS DISTINCT FROM NEW.stock OR OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION auto_update_product_status_on_stock_change();

-- 为 super_deal_products 表创建触发器
DROP TRIGGER IF EXISTS trigger_auto_update_super_deal_status ON super_deal_products;
CREATE TRIGGER trigger_auto_update_super_deal_status
  BEFORE UPDATE ON super_deal_products
  FOR EACH ROW
  WHEN (OLD.stock IS DISTINCT FROM NEW.stock OR OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION auto_update_product_status_on_stock_change();

-- ==================================================
-- 第五部分：创建定时任务函数，将到期的SCHEDULED商品转为ON_SALE
-- ==================================================
-- 注意：此函数需要由外部定时任务（如 pg_cron）定期调用
-- 或者由应用层定期调用
CREATE OR REPLACE FUNCTION process_scheduled_products()
RETURNS TABLE(updated_count INTEGER) AS $$
DECLARE
  updated_rows INTEGER := 0;
  products_updated INTEGER;
  deals_updated INTEGER;
BEGIN
  -- 只处理 status='SCHEDULED' AND scheduled_at <= now() 的商品
  -- 转换后：
  --   - stock > 0 → ON_SALE
  --   - stock <= 0 → SOLD_OUT
  -- 转换后清空 scheduled_at
  
  -- 处理 products 表
  UPDATE products
  SET 
    status = CASE 
      WHEN stock > 0 THEN 'ON_SALE'
      ELSE 'SOLD_OUT'
    END,
    scheduled_at = NULL
  WHERE status = 'SCHEDULED'
    AND scheduled_at IS NOT NULL
    AND scheduled_at <= NOW();
  
  GET DIAGNOSTICS products_updated = ROW_COUNT;
  updated_rows := updated_rows + products_updated;
  
  -- 同样处理 super_deal_products 表
  UPDATE super_deal_products
  SET 
    status = CASE 
      WHEN stock > 0 THEN 'ON_SALE'
      ELSE 'SOLD_OUT'
    END,
    scheduled_at = NULL
  WHERE status = 'SCHEDULED'
    AND scheduled_at IS NOT NULL
    AND scheduled_at <= NOW();
  
  GET DIAGNOSTICS deals_updated = ROW_COUNT;
  updated_rows := updated_rows + deals_updated;
  
  RETURN QUERY SELECT updated_rows;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION process_scheduled_products() IS 
'处理到期的定时上架商品：将SCHEDULED状态转为ON_SALE（stock>0）或SOLD_OUT（stock<=0），并清空scheduled_at。只处理scheduled_at<=now()的商品。';
