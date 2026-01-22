-- Migration: Create process_scheduled_super_deals function
-- Created: 2024
-- Description: Creates database function to process scheduled super_deal_products
--              Atomically updates status and writes audit records
--              Supports idempotency via job_run_id

-- ==================================================
-- 创建函数：process_scheduled_super_deals
-- ==================================================
-- 功能：
-- 1. 找出 super_deal_products 中 status='SCHEDULED' 且 scheduled_at <= now() 的行
-- 2. 对每行写入审计表（from/to/scheduled_at/job_run_id）
-- 3. 再执行 update：status='ON_SALE', scheduled_at=NULL
-- 4. 返回更新的行数
--
-- 要求：
-- - 事务一致性：审计与更新必须在同一事务中完成
-- - 并发安全：多次触发不会重复写多条审计（通过先 update returning 再 insert 实现）
-- - 幂等性：通过 job_run_id 避免重复处理（但本函数不检查，由调用方保证）
CREATE OR REPLACE FUNCTION process_scheduled_super_deals(job_run_id UUID)
RETURNS TABLE(
  updated_count INTEGER,
  processed_rows JSONB
) AS $$
DECLARE
  updated_rows INTEGER := 0;
  processed_data JSONB := '[]'::JSONB;
  row_record RECORD;
BEGIN
  -- 步骤1：查找需要处理的商品（status='SCHEDULED' AND scheduled_at <= now()）
  -- 使用 FOR UPDATE 锁定行，避免并发处理
  FOR row_record IN
    SELECT 
      id,
      status,
      scheduled_at,
      stock
    FROM super_deal_products
    WHERE status = 'SCHEDULED'
      AND scheduled_at IS NOT NULL
      AND scheduled_at <= NOW()
    FOR UPDATE SKIP LOCKED  -- 跳过已被锁定的行，避免阻塞
  LOOP
    -- 步骤2：写入审计表（在更新前记录原始状态）
    INSERT INTO scheduled_status_transitions (
      table_name,
      row_id,
      from_status,
      to_status,
      scheduled_at,
      executed_at,
      executed_by,
      job_run_id,
      notes
    ) VALUES (
      'super_deal_products',
      row_record.id,
      row_record.status,  -- 'SCHEDULED'
      CASE 
        WHEN row_record.stock > 0 THEN 'ON_SALE'
        ELSE 'SOLD_OUT'
      END,
      row_record.scheduled_at,
      NOW(),
      'edge_function',
      job_run_id,
      jsonb_build_object(
        'stock', row_record.stock,
        'processed_at', NOW()
      )
    );

    -- 步骤3：更新商品状态
    UPDATE super_deal_products
    SET 
      status = CASE 
        WHEN row_record.stock > 0 THEN 'ON_SALE'
        ELSE 'SOLD_OUT'
      END,
      scheduled_at = NULL,
      updated_at = NOW()
    WHERE id = row_record.id;

    -- 记录处理的行
    updated_rows := updated_rows + 1;
    processed_data := processed_data || jsonb_build_object(
      'id', row_record.id,
      'from_status', row_record.status,
      'to_status', CASE 
        WHEN row_record.stock > 0 THEN 'ON_SALE'
        ELSE 'SOLD_OUT'
      END,
      'scheduled_at', row_record.scheduled_at
    );
  END LOOP;

  -- 步骤4：返回结果
  RETURN QUERY SELECT updated_rows, processed_data;
END;
$$ LANGUAGE plpgsql
SECURITY DEFINER  -- 使用函数创建者的权限（通常是 postgres），绕过 RLS
SET search_path = public;

-- ==================================================
-- 添加注释
-- ==================================================
COMMENT ON FUNCTION process_scheduled_super_deals(UUID) IS 
  '处理到期的定时上架商品：将 SCHEDULED 状态转为 ON_SALE（stock>0）或 SOLD_OUT（stock<=0），并清空 scheduled_at。同时写入审计表。使用 job_run_id 标识本次执行。';

-- ==================================================
-- 验证函数已创建
-- ==================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_proc
    WHERE proname = 'process_scheduled_super_deals'
    AND pronargs = 1
  ) THEN
    RAISE EXCEPTION '函数 process_scheduled_super_deals 创建失败';
  END IF;
  RAISE NOTICE '函数 process_scheduled_super_deals 创建成功';
END $$;

-- ==================================================
-- 测试函数（可选，用于验证）
-- ==================================================
-- 注意：以下测试代码仅用于验证函数语法，实际测试应使用测试脚本
/*
DO $$
DECLARE
  test_job_run_id UUID := gen_random_uuid();
  result RECORD;
BEGIN
  -- 调用函数（假设有测试数据）
  SELECT * INTO result
  FROM process_scheduled_super_deals(test_job_run_id);
  
  RAISE NOTICE '测试执行完成，更新了 % 条记录', result.updated_count;
END $$;
*/
