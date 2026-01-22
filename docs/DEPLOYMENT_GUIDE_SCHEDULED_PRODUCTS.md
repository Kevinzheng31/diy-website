# 定时上架机制部署指南

**生成时间**: 2024  
**功能**: super_deal_products 定时上架自动处理  
**文档版本**: 1.0

---

## 交付物清单

### 1. 技术文档
- ✅ `docs/TECHNICAL_OVERVIEW.md` - 技术概览文档
- ✅ `docs/RUNBOOK_SCHEDULED_PRODUCTS.md` - 运维手册

### 2. 数据库迁移文件
- ✅ `migrations/052_create_scheduled_transition_audit.sql` - 创建审计表
- ✅ `migrations/053_process_scheduled_super_deals.sql` - 创建处理函数

### 3. Edge Function
- ✅ `supabase/functions/process-scheduled-products/index.ts` - 定时处理函数

### 4. 工具脚本
- ✅ `tools/test_scheduled_products.mjs` - 测试脚本
- ✅ `supabase/sql/rollback_last_run.sql` - 回滚脚本

---

## 部署步骤

### 步骤 1: 执行数据库迁移

**1.1 执行审计表迁移**

在 Supabase Dashboard → SQL Editor 中执行：

```sql
-- 执行 migrations/052_create_scheduled_transition_audit.sql
```

或使用 Supabase CLI：

```bash
supabase db push
```

**1.2 执行函数迁移**

在 Supabase Dashboard → SQL Editor 中执行：

```sql
-- 执行 migrations/053_process_scheduled_super_deals.sql
```

**1.3 验证迁移**

```sql
-- 验证审计表已创建
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'scheduled_status_transitions'
);

-- 验证函数已创建
SELECT proname, pronargs 
FROM pg_proc 
WHERE proname = 'process_scheduled_super_deals';
```

---

### 步骤 2: 部署 Edge Function

**2.1 安装 Supabase CLI（如果未安装）**

```bash
npm install -g supabase
```

**2.2 登录 Supabase**

```bash
supabase login
```

**2.3 链接项目**

```bash
supabase link --project-ref your-project-ref
```

**2.4 部署 Edge Function**

```bash
supabase functions deploy process-scheduled-products
```

**2.5 配置环境变量**

在 Supabase Dashboard → Edge Functions → process-scheduled-products → Settings → Environment Variables 中配置：

- `SUPABASE_URL`: 你的 Supabase 项目 URL（通常自动配置）
- `SUPABASE_SERVICE_ROLE_KEY`: 你的 Supabase 服务角色密钥
- `CRON_SECRET`: 生成一个强随机字符串（用于验证调度请求）

**生成 CRON_SECRET**:

```bash
# 使用 openssl 生成随机字符串
openssl rand -hex 32

# 或使用 Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

### 步骤 3: 配置 Function Schedule

**3.1 使用 Supabase Dashboard**

1. 登录 Supabase Dashboard
2. 进入 **Database** → **Functions** → **Schedules**
3. 点击 **"Create a new schedule"**
4. 填写配置：
   - **Name**: `process-scheduled-products`
   - **Function**: `process-scheduled-products`
   - **Schedule**: `* * * * *`（每 1 分钟执行一次）
   - **Headers**: 
     - Key: `x-cron-secret`
     - Value: `<你的 CRON_SECRET 值>`
5. 点击 **"Create schedule"**

**3.2 验证 Schedule**

- 确认 schedule 状态为 `active`
- 等待 1-2 分钟，查看 Edge Function 日志，确认有执行记录

---

### 步骤 4: 测试验证

**4.1 运行测试脚本**

```bash
# 设置环境变量
export SUPABASE_URL="https://your-project.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
export CRON_SECRET="your-cron-secret"

# 运行测试
node tools/test_scheduled_products.mjs
```

**4.2 手动验证**

1. 在管理员后台创建一个 `SCHEDULED` 状态的商品，`scheduled_at` 设置为 5 分钟前
2. 手动触发 Edge Function（使用 curl 或测试脚本）
3. 验证商品状态已更新为 `ON_SALE`
4. 验证审计记录已创建

---

## 环境变量配置清单

### Edge Function 环境变量

在 Supabase Dashboard → Edge Functions → process-scheduled-products → Settings → Environment Variables 中配置：

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `SUPABASE_URL` | Supabase 项目 URL | `https://xxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 服务角色密钥 | `eyJhbGc...` |
| `CRON_SECRET` | 调度密钥（强随机字符串） | `a1b2c3d4...` |

### Function Schedule Headers

在 Supabase Dashboard → Database → Functions → Schedules → process-scheduled-products 中配置：

| Header Key | Header Value |
|------------|--------------|
| `x-cron-secret` | `<你的 CRON_SECRET 值>` |

---

## 验收检查清单

### 功能验收

- [ ] 数据库迁移执行成功（审计表和函数已创建）
- [ ] Edge Function 部署成功
- [ ] Edge Function 环境变量配置正确
- [ ] Function Schedule 已创建并激活
- [ ] 测试脚本运行通过
- [ ] 手动验证：SCHEDULED 商品能自动切换为 ON_SALE
- [ ] 审计记录正常写入

### 安全验收

- [ ] `SUPABASE_SERVICE_ROLE_KEY` 仅存在于服务端环境变量
- [ ] `CRON_SECRET` 已配置且为强随机字符串
- [ ] Edge Function 正确校验 `x-cron-secret` header
- [ ] 公共 API 继续使用 anon key + RLS（不受影响）

### 稳定性验收

- [ ] 多次触发不会重复处理（幂等性）
- [ ] 审计记录和状态更新在同一事务中（一致性）
- [ ] 时区处理正确（使用 TIMESTAMPTZ 和 NOW()）

---

## 故障排查

### 问题 1: Edge Function 部署失败

**可能原因**:
- Supabase CLI 未登录
- 项目链接失败
- 网络问题

**解决方案**:
1. 检查 Supabase CLI 登录状态：`supabase projects list`
2. 重新链接项目：`supabase link --project-ref your-project-ref`
3. 检查网络连接

### 问题 2: Edge Function 执行失败

**可能原因**:
- 环境变量未配置
- `CRON_SECRET` 不匹配
- 数据库函数不存在

**解决方案**:
1. 检查 Edge Function 环境变量配置
2. 检查 Function Schedule 的 header 配置
3. 查看 Edge Function 日志定位错误
4. 验证数据库函数已创建

### 问题 3: 商品没有自动上架

**可能原因**:
- Function Schedule 未激活
- cron 表达式错误
- 时区问题

**解决方案**:
1. 检查 Function Schedule 状态
2. 验证 cron 表达式为 `* * * * *`
3. 检查数据库时区和 `scheduled_at` 时区
4. 手动触发 Edge Function 测试

---

## 回滚操作

如果部署出现问题，需要回滚：

### 1. 回滚数据库迁移

```sql
-- 删除函数
DROP FUNCTION IF EXISTS process_scheduled_super_deals(UUID);

-- 删除审计表（谨慎操作，会丢失审计数据）
DROP TABLE IF EXISTS scheduled_status_transitions;
```

### 2. 删除 Edge Function

```bash
supabase functions delete process-scheduled-products
```

### 3. 删除 Function Schedule

在 Supabase Dashboard → Database → Functions → Schedules 中删除 schedule

---

## 维护建议

### 定期检查

1. **每周检查**:
   - Edge Function 执行日志
   - 审计记录数量
   - 错误率

2. **每月检查**:
   - 清理 90 天前的审计记录（可选）
   - 检查 Function Schedule 状态

### 监控指标

建议监控以下指标：
- Edge Function 执行频率（应每 1 分钟执行一次）
- 每次执行处理的商品数量
- Edge Function 错误率
- 从 `scheduled_at` 到实际执行的时间差

---

## 联系支持

如遇到问题，请参考：
- `docs/RUNBOOK_SCHEDULED_PRODUCTS.md` - 详细运维手册
- `docs/TECHNICAL_OVERVIEW.md` - 技术文档

---

**文档维护**: 本文档应与代码同步更新。
