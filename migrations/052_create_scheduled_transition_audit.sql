-- Migration: Create scheduled_status_transitions audit table
-- Created: 2024
-- Description: Creates audit table to track scheduled status transitions for super_deal_products
--              Supports rollback by job_run_id and provides full audit trail

-- ==================================================
-- 创建审计表：scheduled_status_transitions
-- ==================================================
CREATE TABLE IF NOT EXISTS scheduled_status_transitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL DEFAULT 'super_deal_products',
  row_id UUID NOT NULL,                    -- 对应 super_deal_products.id
  product_id UUID NULL,                    -- 冗余字段（如果表里有 product_id 则存储）
  from_status TEXT NOT NULL,               -- 原状态
  to_status TEXT NOT NULL,                 -- 新状态
  scheduled_at TIMESTAMPTZ NULL,           -- 触发时该行原 scheduled_at 值
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  executed_by TEXT NOT NULL DEFAULT 'edge_function',  -- 执行者标识
  job_run_id UUID NOT NULL,                -- 每次任务运行生成一个 run_id，便于关联
  notes JSONB NULL                          -- 记录额外信息（比如命中行数、错误等）
);

-- ==================================================
-- 创建索引
-- ==================================================

-- 索引1：按 row_id 和 executed_at 查询（用于查询某个商品的历史）
CREATE INDEX IF NOT EXISTS idx_scheduled_transitions_row_id_executed 
  ON scheduled_status_transitions(row_id, executed_at DESC);

-- 索引2：按 job_run_id 查询（用于查询某次执行处理的所有商品）
CREATE INDEX IF NOT EXISTS idx_scheduled_transitions_job_run_id 
  ON scheduled_status_transitions(job_run_id);

-- 索引3：按 executed_at 查询（用于时间范围查询）
CREATE INDEX IF NOT EXISTS idx_scheduled_transitions_executed_at 
  ON scheduled_status_transitions(executed_at DESC);

-- 索引4：按 table_name 和 row_id 查询（用于多表支持，未来扩展）
CREATE INDEX IF NOT EXISTS idx_scheduled_transitions_table_row 
  ON scheduled_status_transitions(table_name, row_id);

-- ==================================================
-- 添加注释
-- ==================================================
COMMENT ON TABLE scheduled_status_transitions IS 
  '定时状态转换审计表：记录 super_deal_products 从 SCHEDULED 到 ON_SALE 的状态转换，支持按 job_run_id 回滚';

COMMENT ON COLUMN scheduled_status_transitions.table_name IS 
  '表名（默认 super_deal_products，未来可扩展支持其他表）';

COMMENT ON COLUMN scheduled_status_transitions.row_id IS 
  '对应 super_deal_products.id';

COMMENT ON COLUMN scheduled_status_transitions.from_status IS 
  '原状态（通常是 SCHEDULED）';

COMMENT ON COLUMN scheduled_status_transitions.to_status IS 
  '新状态（通常是 ON_SALE）';

COMMENT ON COLUMN scheduled_status_transitions.scheduled_at IS 
  '触发时该行原 scheduled_at 值（用于回滚时恢复）';

COMMENT ON COLUMN scheduled_status_transitions.executed_at IS 
  '执行时间';

COMMENT ON COLUMN scheduled_status_transitions.executed_by IS 
  '执行者标识（edge_function 或其他）';

COMMENT ON COLUMN scheduled_status_transitions.job_run_id IS 
  '每次任务运行生成一个 UUID，便于关联某次执行处理的所有商品';

COMMENT ON COLUMN scheduled_status_transitions.notes IS 
  '额外信息（JSONB，可记录错误、处理行数等）';

-- ==================================================
-- RLS 策略
-- ==================================================

-- 启用 RLS
ALTER TABLE scheduled_status_transitions ENABLE ROW LEVEL SECURITY;

-- 策略1：公开用户不可读不可写
-- （不创建策略，默认拒绝所有访问）

-- 策略2：管理员可读（通过 service_role 或管理员用户）
CREATE POLICY "Admins can view scheduled status transitions"
  ON scheduled_status_transitions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- 策略3：service_role 可读写（用于 Edge Function）
-- 注意：service_role 默认绕过 RLS，无需创建策略

-- ==================================================
-- 验证
-- ==================================================

-- 验证表已创建
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'scheduled_status_transitions'
  ) THEN
    RAISE EXCEPTION '表 scheduled_status_transitions 创建失败';
  END IF;
  RAISE NOTICE '表 scheduled_status_transitions 创建成功';
END $$;

-- 验证索引已创建
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_indexes 
    WHERE tablename = 'scheduled_status_transitions' 
    AND indexname = 'idx_scheduled_transitions_row_id_executed'
  ) THEN
    RAISE EXCEPTION '索引 idx_scheduled_transitions_row_id_executed 创建失败';
  END IF;
  RAISE NOTICE '所有索引创建成功';
END $$;
