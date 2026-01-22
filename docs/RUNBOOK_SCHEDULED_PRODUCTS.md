# 定时上架机制运维手册

**生成时间**: 2024  
**功能**: super_deal_products 定时上架自动处理  
**文档版本**: 1.0

---

## 1. 功能概述

### 1.1 功能说明

定时上架机制确保 `super_deal_products` 表中 `status='SCHEDULED'` 的商品在 `scheduled_at` 时间到达后自动切换为 `ON_SALE`，无需前端访问或手动操作。

### 1.2 核心组件

1. **审计表**: `scheduled_status_transitions`
   - 记录每次状态转换
   - 支持按 `job_run_id` 查询和回滚

2. **数据库函数**: `process_scheduled_super_deals(job_run_id)`
   - 原子操作：查找到期商品 → 写入审计 → 更新状态
   - 幂等性：通过 `job_run_id` 避免重复处理

3. **Edge Function**: `process-scheduled-products`
   - 每 1 分钟被 Supabase Function Schedule 调用
   - 安全：校验 `x-cron-secret` header

4. **Function Schedule**: Supabase Cron
   - 频率：每 1 分钟执行一次（`* * * * *`）

---

## 2. 手动验证定时上架是否生效

### 2.1 准备测试数据

**步骤 1**: 在管理员后台或直接通过 SQL 创建测试商品

```sql
-- 插入一条 SCHEDULED 状态的商品，scheduled_at 设置为 5 分钟前（确保已到期）
INSERT INTO super_deal_products (
  id,
  title,
  deal_type,
  original_price,
  deal_price,
  stock,
  status,
  scheduled_at,
  order_index
) VALUES (
  gen_random_uuid(),
  '测试定时上架商品',
  'new_deal',
  100.00,
  80.00,
  10,
  'SCHEDULED',
  NOW() - INTERVAL '5 minutes',  -- 设置为 5 分钟前，确保已到期
  0
);
```

**步骤 2**: 记录商品 ID

```sql
-- 查询刚插入的商品 ID
SELECT id, title, status, scheduled_at
FROM super_deal_products
WHERE title = '测试定时上架商品';
```

### 2.2 手动触发 Edge Function

**方式 1**: 使用 curl 命令

```bash
# 设置环境变量
export SUPABASE_URL="https://your-project.supabase.co"
export CRON_SECRET="your-cron-secret-value"

# 调用 Edge Function
curl -X POST \
  "${SUPABASE_URL}/functions/v1/process-scheduled-products" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "x-cron-secret: ${CRON_SECRET}" \
  -H "Content-Type: application/json"
```

**方式 2**: 使用测试脚本

```bash
# 运行测试脚本
node tools/test_scheduled_products.mjs
```

### 2.3 验证结果

**步骤 1**: 检查商品状态是否已更新

```sql
-- 查询商品状态（应该为 ON_SALE，scheduled_at 应该为 NULL）
SELECT id, title, status, scheduled_at, updated_at
FROM super_deal_products
WHERE id = 'your-test-product-id';
```

**预期结果**:
- `status` = `'ON_SALE'`
- `scheduled_at` = `NULL`
- `updated_at` = 当前时间

**步骤 2**: 检查审计记录

```sql
-- 查询审计记录（应该有一条记录）
SELECT 
  id,
  row_id,
  from_status,
  to_status,
  scheduled_at,
  executed_at,
  job_run_id
FROM scheduled_status_transitions
WHERE row_id = 'your-test-product-id'
ORDER BY executed_at DESC
LIMIT 1;
```

**预期结果**:
- `from_status` = `'SCHEDULED'`
- `to_status` = `'ON_SALE'`
- `scheduled_at` = 原来的 `scheduled_at` 值
- `executed_at` = 当前时间
- `job_run_id` = 本次执行的 UUID

---

## 3. 如何查看审计日志

### 3.1 查看所有审计记录

```sql
-- 查看最近 100 条审计记录
SELECT 
  id,
  table_name,
  row_id,
  from_status,
  to_status,
  scheduled_at,
  executed_at,
  executed_by,
  job_run_id,
  notes
FROM scheduled_status_transitions
ORDER BY executed_at DESC
LIMIT 100;
```

### 3.2 查看特定商品的审计历史

```sql
-- 查看某个商品的所有状态转换历史
SELECT 
  id,
  from_status,
  to_status,
  scheduled_at,
  executed_at,
  job_run_id
FROM scheduled_status_transitions
WHERE row_id = 'your-product-id'
ORDER BY executed_at DESC;
```

### 3.3 查看特定 job_run_id 的所有记录

```sql
-- 查看某次执行处理的所有商品
SELECT 
  id,
  row_id,
  from_status,
  to_status,
  scheduled_at,
  executed_at
FROM scheduled_status_transitions
WHERE job_run_id = 'your-job-run-id'
ORDER BY executed_at DESC;
```

### 3.4 统计信息

```sql
-- 统计最近 24 小时的处理情况
SELECT 
  DATE_TRUNC('hour', executed_at) AS hour,
  COUNT(*) AS transition_count,
  COUNT(DISTINCT job_run_id) AS job_run_count
FROM scheduled_status_transitions
WHERE executed_at >= NOW() - INTERVAL '24 hours'
GROUP BY DATE_TRUNC('hour', executed_at)
ORDER BY hour DESC;
```

---

## 4. 如何回滚一次错误上架

### 4.1 查找需要回滚的 job_run_id

**场景**: 某次定时上架执行错误，需要回滚

**步骤 1**: 查找最近执行的 job_run_id

```sql
-- 查找最近一次执行的 job_run_id
SELECT DISTINCT job_run_id, MAX(executed_at) AS last_executed
FROM scheduled_status_transitions
GROUP BY job_run_id
ORDER BY last_executed DESC
LIMIT 1;
```

**步骤 2**: 查看该 job_run_id 处理了哪些商品

```sql
-- 查看该次执行处理的所有商品
SELECT 
  st.row_id,
  st.from_status,
  st.to_status,
  st.scheduled_at AS original_scheduled_at,
  st.executed_at,
  sdp.title,
  sdp.status AS current_status
FROM scheduled_status_transitions st
LEFT JOIN super_deal_products sdp ON st.row_id = sdp.id
WHERE st.job_run_id = 'your-job-run-id'
ORDER BY st.executed_at DESC;
```

### 4.2 执行回滚

**方式 1**: 使用回滚脚本

```bash
# 在 Supabase Dashboard SQL Editor 中执行
# 或使用 psql 连接执行
psql -h your-db-host -U postgres -d postgres -f supabase/sql/rollback_last_run.sql
```

**方式 2**: 手动执行回滚 SQL

```sql
-- 回滚指定 job_run_id 的所有状态转换
-- 注意：此操作会恢复 scheduled_at，并将 status 改回 SCHEDULED

DO $$
DECLARE
  target_job_run_id UUID := 'your-job-run-id';
  rollback_count INTEGER := 0;
BEGIN
  -- 更新商品状态和 scheduled_at
  UPDATE super_deal_products sdp
  SET 
    status = st.from_status,
    scheduled_at = st.scheduled_at,
    updated_at = NOW()
  FROM scheduled_status_transitions st
  WHERE st.job_run_id = target_job_run_id
    AND st.row_id = sdp.id
    AND st.to_status = 'ON_SALE'  -- 只回滚转为 ON_SALE 的记录
    AND sdp.status = 'ON_SALE';   -- 只回滚当前仍为 ON_SALE 的记录
  
  GET DIAGNOSTICS rollback_count = ROW_COUNT;
  
  RAISE NOTICE '已回滚 % 条记录', rollback_count;
END $$;
```

### 4.3 验证回滚结果

```sql
-- 验证回滚后的状态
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
WHERE st.job_run_id = 'your-job-run-id'
ORDER BY st.executed_at DESC;
```

**预期结果**:
- `status` = `'SCHEDULED'`（已回滚）
- `scheduled_at` = 原来的值（已恢复）

---

## 5. 常见故障排查清单

### 5.1 时区问题

**症状**: 商品没有在预期时间上架

**排查步骤**:

1. **检查数据库时区**:
```sql
-- 查看数据库当前时区
SHOW timezone;

-- 查看当前时间
SELECT NOW(), CURRENT_TIMESTAMP;
```

2. **检查 scheduled_at 时区**:
```sql
-- 查看商品的 scheduled_at 值（注意时区）
SELECT 
  id,
  title,
  status,
  scheduled_at,
  scheduled_at AT TIME ZONE 'UTC' AS scheduled_at_utc,
  NOW() AS current_time
FROM super_deal_products
WHERE status = 'SCHEDULED';
```

3. **修复建议**:
   - 确保 `scheduled_at` 使用 `TIMESTAMPTZ` 类型
   - 存储时使用 UTC 时区或明确指定时区
   - 比较时使用 `NOW()`（数据库服务器时区）

### 5.2 RLS 权限问题

**症状**: Edge Function 执行失败，提示权限不足

**排查步骤**:

1. **检查 Edge Function 环境变量**:
   - 确认 `SUPABASE_SERVICE_ROLE_KEY` 已设置
   - 确认 `SUPABASE_URL` 已设置
   - 确认 `CRON_SECRET` 已设置

2. **检查数据库函数权限**:
```sql
-- 查看函数定义和权限
SELECT 
  proname,
  prosecdef,  -- 应该为 true（SECURITY DEFINER）
  proowner
FROM pg_proc
WHERE proname = 'process_scheduled_super_deals';
```

3. **修复建议**:
   - 确保函数使用 `SECURITY DEFINER`
   - 确保 Edge Function 使用 `service_role` key
   - 检查 RLS 策略是否阻止了更新（service_role 应绕过 RLS）

### 5.3 调度未触发

**症状**: 商品没有自动上架，Edge Function 没有被调用

**排查步骤**:

1. **检查 Function Schedule 配置**:
   - 登录 Supabase Dashboard
   - 进入 Database → Functions → Schedules
   - 确认 `process-scheduled-products` schedule 已创建
   - 确认 cron 表达式为 `* * * * *`（每 1 分钟）
   - 确认 schedule 状态为 `active`

2. **检查 Edge Function 日志**:
   - 进入 Supabase Dashboard → Edge Functions → process-scheduled-products → Logs
   - 查看是否有错误日志
   - 查看最近执行时间

3. **手动触发测试**:
```bash
# 使用 curl 手动触发
curl -X POST \
  "${SUPABASE_URL}/functions/v1/process-scheduled-products" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "x-cron-secret: ${CRON_SECRET}"
```

4. **修复建议**:
   - 如果 schedule 不存在，按照"配置 Function Schedule"章节创建
   - 如果 schedule 存在但未触发，检查 cron 表达式和时区设置
   - 如果 Edge Function 报错，查看日志并修复

### 5.4 重复处理问题

**症状**: 同一条商品被多次处理，产生多条审计记录

**排查步骤**:

1. **检查 job_run_id 唯一性**:
```sql
-- 查看是否有重复的 job_run_id 处理同一条商品
SELECT 
  row_id,
  job_run_id,
  COUNT(*) AS count
FROM scheduled_status_transitions
GROUP BY row_id, job_run_id
HAVING COUNT(*) > 1;
```

2. **检查函数幂等性**:
   - 确认 `process_scheduled_super_deals` 函数使用 `job_run_id` 避免重复
   - 确认函数在事务中执行（原子性）

3. **修复建议**:
   - 如果发现重复，检查函数实现是否正确使用 `job_run_id`
   - 考虑在审计表添加唯一约束：`(row_id, job_run_id)`

### 5.5 审计记录缺失

**症状**: 商品状态已更新，但没有审计记录

**排查步骤**:

1. **检查审计表是否存在**:
```sql
-- 检查表是否存在
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'scheduled_status_transitions'
);
```

2. **检查函数是否写入审计**:
   - 查看 `process_scheduled_super_deals` 函数实现
   - 确认函数在更新前先写入审计表

3. **修复建议**:
   - 如果表不存在，执行迁移文件 `migrations/052_create_scheduled_transition_audit.sql`
   - 如果函数未写入审计，检查函数实现并修复

---

## 6. 配置 Function Schedule

### 6.1 使用 Supabase Dashboard

**步骤 1**: 登录 Supabase Dashboard

**步骤 2**: 进入 Database → Functions → Schedules

**步骤 3**: 点击 "Create a new schedule"

**步骤 4**: 填写配置:
- **Name**: `process-scheduled-products`
- **Function**: `process-scheduled-products`
- **Schedule**: `* * * * *`（每 1 分钟）
- **Headers**: 
  - Key: `x-cron-secret`
  - Value: `<你的 CRON_SECRET 值>`

**步骤 5**: 点击 "Create schedule"

### 6.2 使用 Supabase CLI（如果可用）

```bash
# 创建 schedule（需要 Supabase CLI 支持）
supabase functions schedules create \
  --function process-scheduled-products \
  --cron "* * * * *" \
  --header "x-cron-secret:${CRON_SECRET}"
```

**注意**: Supabase CLI 的 schedule 功能可能因版本而异，建议使用 Dashboard 配置。

---

## 7. 验收标准（必须全部满足）

### 7.1 功能验收

- ✅ **到点自动上架**: `SCHEDULED` 商品在 `scheduled_at` 时间到达后自动切换为 `ON_SALE`
- ✅ **无需前端访问**: 不依赖用户访问页面，完全由后台调度触发
- ✅ **scheduled_at 清空**: 状态转换后 `scheduled_at` 自动设置为 `NULL`

### 7.2 审计验收

- ✅ **审计记录可查**: 每次状态转换都有对应的审计记录
- ✅ **审计信息完整**: 包含 `from_status`, `to_status`, `scheduled_at`, `job_run_id` 等字段
- ✅ **可按 job_run_id 查询**: 可以查询某次执行处理的所有商品

### 7.3 回滚验收

- ✅ **可按 job_run_id 回滚**: 可以回滚某次执行的所有状态转换
- ✅ **回滚幂等**: 多次执行回滚脚本不会产生副作用
- ✅ **回滚安全**: 只回滚指定 `job_run_id` 的记录，不影响其他记录

### 7.4 稳定性验收

- ✅ **幂等性**: 多次触发不会重复处理同一条商品（通过 `job_run_id` 保证）
- ✅ **事务一致性**: 审计记录和状态更新在同一事务中完成
- ✅ **时区正确**: 使用 `TIMESTAMPTZ` 和 `NOW()` 确保时区处理正确

### 7.5 安全验收

- ✅ **CRON_SECRET 验证**: Edge Function 校验 `x-cron-secret` header
- ✅ **service_role 安全**: `SUPABASE_SERVICE_ROLE_KEY` 仅存在于服务端环境变量
- ✅ **RLS 策略**: 公共 API 继续使用 anon key + RLS，不受影响

---

## 8. 监控建议

### 8.1 监控指标

1. **执行频率**: 每 1 分钟执行一次（通过 Function Schedule 日志监控）
2. **处理商品数**: 每次执行处理的商品数量（通过审计表统计）
3. **错误率**: Edge Function 执行失败率（通过 Edge Function 日志监控）
4. **延迟**: 从 `scheduled_at` 到实际执行的时间差（通过审计表计算）

### 8.2 告警设置

建议设置以下告警:
- Edge Function 连续失败超过 3 次
- 单次执行处理的商品数异常（如超过 100 条）
- 审计记录缺失（商品状态已更新但无审计记录）

---

## 9. 维护操作

### 9.1 定期清理审计记录

```sql
-- 清理 90 天前的审计记录（可选，根据业务需求调整）
DELETE FROM scheduled_status_transitions
WHERE executed_at < NOW() - INTERVAL '90 days';
```

### 9.2 调整执行频率

如果需要调整执行频率（如改为每 5 分钟执行一次）:

1. 在 Supabase Dashboard 中修改 Function Schedule 的 cron 表达式
2. 更新本文档中的频率说明

**注意**: 执行频率不应低于 1 分钟，否则可能影响用户体验。

---

## 10. 故障恢复流程

### 10.1 Edge Function 故障

1. **检查日志**: 查看 Edge Function 日志，定位错误原因
2. **修复代码**: 修复 Edge Function 代码
3. **重新部署**: 重新部署 Edge Function
4. **验证**: 手动触发测试，确认修复成功

### 10.2 数据库函数故障

1. **检查函数**: 查看 `process_scheduled_super_deals` 函数定义
2. **修复函数**: 执行修复 SQL（创建新的迁移文件）
3. **验证**: 手动调用函数测试

### 10.3 数据不一致

1. **识别问题**: 通过审计表识别不一致的数据
2. **回滚**: 使用回滚脚本回滚错误的状态转换
3. **修复**: 修复根本原因（如函数逻辑错误）
4. **重新处理**: 重新触发处理（如果需要）

---

**文档维护**: 本文档应与代码同步更新，特别是新增功能或修改配置时。
