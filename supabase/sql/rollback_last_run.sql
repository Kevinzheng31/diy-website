-- 回滚脚本：rollback_last_run.sql
-- 功能：按 job_run_id 回滚一次定时上架执行
-- 使用方式：
--   1. 在 Supabase Dashboard SQL Editor 中执行
--   2. 或使用 psql: psql -h host -U user -d db -f rollback_last_run.sql
--
-- 注意：
--   - 此脚本会回滚指定 job_run_id 的所有状态转换
--   - 只回滚转为 ON_SALE 的记录（不处理转为 SOLD_OUT 的记录）
--   - 幂等：多次执行不会产生副作用
--   - 安全：只回滚指定 job_run_id 的记录，不影响其他记录

-- ==================================================
-- 使用说明
-- ==================================================
-- 在执行此脚本前，请先查找需要回滚的 job_run_id：
--
-- SELECT DISTINCT job_run_id, MAX(executed_at) AS last_executed
-- FROM scheduled_status_transitions
-- GROUP BY job_run_id
-- ORDER BY last_executed DESC
-- LIMIT 10;
--
-- 然后将下面的 'your-job-run-id' 替换为实际的 job_run_id

-- ==================================================
-- 配置：设置要回滚的 job_run_id
-- ==================================================
DO $$
DECLARE
  -- ⚠️ 请将下面的 UUID 替换为实际要回滚的 job_run_id
  target_job_run_id UUID := 'your-job-run-id'::UUID;
  
  -- 统计变量
  rollback_count INTEGER := 0;
  skipped_count INTEGER := 0;
  error_count INTEGER := 0;
BEGIN
  -- 验证 job_run_id 是否存在
  IF NOT EXISTS (
    SELECT 1 FROM scheduled_status_transitions
    WHERE job_run_id = target_job_run_id
  ) THEN
    RAISE EXCEPTION '未找到 job_run_id: %', target_job_run_id;
  END IF;

  RAISE NOTICE '开始回滚 job_run_id: %', target_job_run_id;
  RAISE NOTICE '==========================================';

  -- 步骤1：回滚商品状态和 scheduled_at
  -- 只回滚转为 ON_SALE 的记录（不处理转为 SOLD_OUT 的记录）
  -- 只回滚当前仍为 ON_SALE 的记录（避免回滚已被手动修改的记录）
  UPDATE super_deal_products sdp
  SET 
    status = st.from_status,           -- 恢复为 SCHEDULED
    scheduled_at = st.scheduled_at,    -- 恢复原 scheduled_at
    updated_at = NOW()
  FROM scheduled_status_transitions st
  WHERE st.job_run_id = target_job_run_id
    AND st.row_id = sdp.id
    AND st.to_status = 'ON_SALE'       -- 只回滚转为 ON_SALE 的记录
    AND sdp.status = 'ON_SALE';         -- 只回滚当前仍为 ON_SALE 的记录
  
  GET DIAGNOSTICS rollback_count = ROW_COUNT;

  -- 步骤2：统计跳过的记录（转为 SOLD_OUT 的记录）
  SELECT COUNT(*) INTO skipped_count
  FROM scheduled_status_transitions st
  JOIN super_deal_products sdp ON st.row_id = sdp.id
  WHERE st.job_run_id = target_job_run_id
    AND st.to_status = 'SOLD_OUT';

  -- 步骤3：统计错误（商品不存在或状态已改变）
  SELECT COUNT(*) INTO error_count
  FROM scheduled_status_transitions st
  LEFT JOIN super_deal_products sdp ON st.row_id = sdp.id
  WHERE st.job_run_id = target_job_run_id
    AND (
      sdp.id IS NULL                    -- 商品不存在
      OR (st.to_status = 'ON_SALE' AND sdp.status != 'ON_SALE')  -- 状态已改变
    );

  -- 输出结果
  RAISE NOTICE '回滚完成！';
  RAISE NOTICE '==========================================';
  RAISE NOTICE '成功回滚: % 条记录', rollback_count;
  RAISE NOTICE '跳过（转为 SOLD_OUT）: % 条记录', skipped_count;
  RAISE NOTICE '错误（商品不存在或状态已改变）: % 条记录', error_count;
  RAISE NOTICE '==========================================';

  -- 显示回滚的商品详情
  IF rollback_count > 0 THEN
    RAISE NOTICE '回滚的商品列表:';
    FOR rec IN
      SELECT 
        sdp.id,
        sdp.title,
        st.from_status,
        st.to_status,
        st.scheduled_at AS original_scheduled_at
      FROM scheduled_status_transitions st
      JOIN super_deal_products sdp ON st.row_id = sdp.id
      WHERE st.job_run_id = target_job_run_id
        AND st.to_status = 'ON_SALE'
        AND sdp.status = st.from_status  -- 已成功回滚
      ORDER BY st.executed_at DESC
    LOOP
      RAISE NOTICE '  - ID: %, 标题: %, 状态: % → % (已恢复), scheduled_at: %',
        rec.id, rec.title, rec.from_status, rec.to_status, rec.original_scheduled_at;
    END LOOP;
  END IF;

  -- 显示跳过的记录
  IF skipped_count > 0 THEN
    RAISE NOTICE '跳过的记录（转为 SOLD_OUT，不自动回滚）:';
    FOR rec IN
      SELECT 
        sdp.id,
        sdp.title,
        st.from_status,
        st.to_status
      FROM scheduled_status_transitions st
      JOIN super_deal_products sdp ON st.row_id = sdp.id
      WHERE st.job_run_id = target_job_run_id
        AND st.to_status = 'SOLD_OUT'
      ORDER BY st.executed_at DESC
    LOOP
      RAISE NOTICE '  - ID: %, 标题: %, 状态: % → % (跳过，需手动处理)',
        rec.id, rec.title, rec.from_status, rec.to_status;
    END LOOP;
  END IF;

  -- 显示错误记录
  IF error_count > 0 THEN
    RAISE WARNING '以下记录无法回滚（商品不存在或状态已改变）:';
    FOR rec IN
      SELECT 
        st.row_id,
        st.from_status,
        st.to_status,
        CASE 
          WHEN sdp.id IS NULL THEN '商品不存在'
          ELSE '状态已改变（当前: ' || sdp.status || '）'
        END AS reason
      FROM scheduled_status_transitions st
      LEFT JOIN super_deal_products sdp ON st.row_id = sdp.id
      WHERE st.job_run_id = target_job_run_id
        AND (
          sdp.id IS NULL
          OR (st.to_status = 'ON_SALE' AND sdp.status != 'ON_SALE')
        )
      ORDER BY st.executed_at DESC
    LOOP
      RAISE WARNING '  - ID: %, 原因: %', rec.row_id, rec.reason;
    END LOOP;
  END IF;

END $$;

-- ==================================================
-- 验证回滚结果（可选）
-- ==================================================
-- 执行以下查询验证回滚结果：
/*
SELECT 
  sdp.id,
  sdp.title,
  sdp.status,
  sdp.scheduled_at,
  st.from_status,
  st.to_status,
  st.executed_at
FROM super_deal_products sdp
JOIN scheduled_status_transitions st ON sdp.id = st.row_id
WHERE st.job_run_id = 'your-job-run-id'::UUID
ORDER BY st.executed_at DESC;
*/
