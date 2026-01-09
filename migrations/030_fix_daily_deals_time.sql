-- Migration: Fix daily deals time fields - set to long-term valid
-- Created: 2024
-- Description: Sets existing active daily deals to long-term valid (start_at = 1 day ago, end_at = NULL)
-- WARNING: This script is idempotent and safe to run multiple times

-- ==================================================
-- 修复今日特价时间字段
-- ==================================================
-- 目标：将 is_active=true 的记录调整为长期有效
-- - start_at = NOW() - INTERVAL '1 day' (确保已开始)
-- - end_at = NULL (长期有效)
-- ==================================================

DO $$
DECLARE
  affected_count INTEGER;
  affected_records RECORD;
BEGIN
  -- 打印修复前的状态
  RAISE NOTICE '========== 开始修复今日特价时间字段 ==========';
  RAISE NOTICE '修复条件: is_active = true';
  RAISE NOTICE '修复内容:';
  RAISE NOTICE '  - start_at = NOW() - INTERVAL ''1 day''';
  RAISE NOTICE '  - end_at = NULL (长期有效)';
  RAISE NOTICE '==========================================';

  -- 查询将要修复的记录
  RAISE NOTICE '将要修复的记录:';
  FOR affected_records IN
    SELECT id, start_at, end_at, order_index, product_id
    FROM home_daily_deals
    WHERE is_active = true
  LOOP
    RAISE NOTICE '  id=%, start_at=%, end_at=%, order_index=%, product_id=%',
      affected_records.id,
      affected_records.start_at,
      COALESCE(affected_records.end_at::text, 'NULL'),
      COALESCE(affected_records.order_index::text, 'NULL'),
      affected_records.product_id;
  END LOOP;

  -- 执行修复：只修改 is_active=true 的记录
  UPDATE home_daily_deals
  SET 
    start_at = NOW() - INTERVAL '1 day',
    end_at = NULL
  WHERE is_active = true;

  -- 获取受影响的记录数
  GET DIAGNOSTICS affected_count = ROW_COUNT;

  -- 打印修复后的状态
  RAISE NOTICE '==========================================';
  RAISE NOTICE '修复完成！受影响的记录数: %', affected_count;
  RAISE NOTICE '修复后的记录:';
  
  FOR affected_records IN
    SELECT id, start_at, end_at, order_index, product_id
    FROM home_daily_deals
    WHERE is_active = true
  LOOP
    RAISE NOTICE '  id=%, start_at=%, end_at=%, order_index=%, product_id=%',
      affected_records.id,
      affected_records.start_at,
      COALESCE(affected_records.end_at::text, 'NULL'),
      COALESCE(affected_records.order_index::text, 'NULL'),
      affected_records.product_id;
  END LOOP;
  
  RAISE NOTICE '==========================================';
  RAISE NOTICE '修复说明:';
  RAISE NOTICE '  - start_at 已设置为 1 天前（确保已开始）';
  RAISE NOTICE '  - end_at 已设置为 NULL（长期有效）';
  RAISE NOTICE '  - 只修改了 is_active=true 的记录';
  RAISE NOTICE '  - 其他字段保持不变';
  RAISE NOTICE '==========================================';
END $$;

-- ==================================================
-- 验证修复结果
-- ==================================================
-- 查询修复后的记录，确认时间条件满足
SELECT 
  id,
  is_active,
  start_at,
  end_at,
  order_index,
  product_id,
  CASE 
    WHEN is_active = false THEN '已禁用'
    WHEN start_at > NOW() THEN '未开始'
    WHEN end_at IS NOT NULL AND end_at < NOW() THEN '已过期'
    WHEN end_at IS NULL THEN '长期有效 ✓'
    ELSE '当前有效 ✓'
  END AS status
FROM home_daily_deals
WHERE is_active = true
ORDER BY order_index, created_at;

