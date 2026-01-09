# 今日特价模块调试分析报告

> **问题**: API 返回的 daily deals 始终为 0 条  
> **调试日期**: 2024

---

## 🔍 已添加的调试功能

### 第一步：打印 API 查询前的原始 SQL 条件 ✅

已在 `app/api/home/daily-deals/route.ts` 中添加：

1. ✅ 打印筛选条件：
   - `is_active = true`
   - `start_at <= now`
   - `(end_at IS NULL OR end_at >= now)`
   - 当前服务器时间 `now`

2. ✅ 打印数据库查询得到的原始数据条数（`allData`）

### 第二步：检查过滤逻辑 ✅

已添加详细日志，确认过滤逻辑：

```typescript
// 过滤条件 EXACTLY 为：
is_active = true
start_at <= now
(end_at IS NULL OR end_at >= now)
```

### 第三步：检查数据库里实际数据 ✅

已添加调试查询：

```sql
SELECT id, is_active, start_at, end_at, order_index, sort, product_id, created_at
FROM home_daily_deals
ORDER BY created_at DESC
LIMIT 10;
```

### 第四步：核查迁移脚本 ✅

迁移脚本检查清单：

- ✅ `migrations/028_fix_daily_deals_fields.sql` 已创建
- ✅ `start_at` 字段：`NOT NULL DEFAULT NOW()`
- ✅ `end_at` 字段：允许 `NULL`
- ✅ `order_index` 字段：`NOT NULL DEFAULT 0`
- ✅ `sort` 字段：保留兼容

---

## 🎯 可能的原因分析

### 原因 1: 数据库中没有数据 ⚠️

**症状**: 调试查询返回 0 条记录

**验证方法**: 查看控制台日志中的"数据库实际数据（最近10条）"

**修复方案**:
```sql
-- 检查是否有数据
SELECT COUNT(*) FROM home_daily_deals;

-- 如果没有数据，需要插入测试数据
-- 参考 migrations/029_test_daily_deals_data.sql
```

---

### 原因 2: 所有记录的 start_at 都是未来时间 ⚠️

**症状**: 
- 调试查询有数据
- 但 `allData` 为 0 条（因为 `.lte('start_at', now)` 过滤掉了）

**验证方法**: 查看日志中的 `start_at` 值，确认是否都大于当前时间

**修复方案**:
```sql
-- 更新所有记录的 start_at 为过去时间
UPDATE home_daily_deals 
SET start_at = NOW() - INTERVAL '1 day'
WHERE start_at > NOW();
```

---

### 原因 3: 所有记录的 end_at 都是过去时间 ⚠️

**症状**:
- `allData` 有数据
- 但 `filteredData` 为 0 条（因为 `end_at < now` 被过滤掉了）

**验证方法**: 查看日志中的 `end_at` 值，确认是否都小于当前时间

**修复方案**:
```sql
-- 方案 A: 设置为长期有效（推荐）
UPDATE home_daily_deals 
SET end_at = NULL
WHERE end_at < NOW();

-- 方案 B: 延长结束时间
UPDATE home_daily_deals 
SET end_at = NOW() + INTERVAL '30 days'
WHERE end_at < NOW();
```

---

### 原因 4: 所有记录都没有关联的 product 数据 ⚠️

**症状**:
- `allData` 有数据
- 但 `filteredData` 为 0 条（因为 JOIN 失败，`deal.product` 为 `null`）

**验证方法**: 查看日志中的 `product` 字段，确认是否为 `NULL`

**可能原因**:
- `product_id` 引用的 `products` 表中不存在对应记录
- `products` 表中的记录被删除（级联删除可能未生效）

**修复方案**:
```sql
-- 检查是否有无效的 product_id
SELECT d.id, d.product_id, p.id as product_exists
FROM home_daily_deals d
LEFT JOIN products p ON d.product_id = p.id
WHERE p.id IS NULL;

-- 如果有无效的 product_id，需要：
-- 1. 删除无效的 daily_deals 记录，或
-- 2. 更新 product_id 为有效的产品 ID
```

---

### 原因 5: 迁移脚本未执行，字段不存在 ⚠️

**症状**: 
- 查询报错：`column "start_at" does not exist` 或类似错误

**验证方法**: 查看控制台是否有 SQL 错误

**修复方案**:
```sql
-- 检查字段是否存在
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'home_daily_deals'
ORDER BY ordinal_position;

-- 如果字段不存在，执行迁移脚本
-- migrations/028_fix_daily_deals_fields.sql
```

---

### 原因 6: RLS 策略阻止查询（不太可能）⚠️

**症状**: 
- 使用 `SERVICE_ROLE_KEY` 应该绕过 RLS
- 但如果配置错误，可能仍会被 RLS 阻止

**验证方法**: 检查 API 是否使用了 `SUPABASE_SERVICE_ROLE_KEY`

**修复方案**:
- 确认 API 代码中使用的是 `SUPABASE_SERVICE_ROLE_KEY`（不是 `NEXT_PUBLIC_SUPABASE_ANON_KEY`）
- 如果使用 service role key，RLS 应该被绕过

---

### 原因 7: is_active 字段为 false ⚠️

**症状**:
- 数据库有数据
- 但 `allData` 为 0 条（因为 `.eq('is_active', true)` 过滤掉了）

**验证方法**: 查看日志中的 `is_active` 值

**修复方案**:
```sql
-- 启用所有记录
UPDATE home_daily_deals 
SET is_active = true
WHERE is_active = false;
```

---

## 🔧 修复方案清单

### 立即执行的诊断步骤

1. ✅ **查看控制台日志**
   - 运行 API 请求
   - 查看所有 `[DailyDeals]` 开头的日志
   - 记录每个过滤步骤的数据条数

2. ✅ **检查数据库数据**
   - 执行调试查询，查看实际数据
   - 确认字段值是否符合预期

3. ✅ **验证迁移脚本**
   - 确认 `028_fix_daily_deals_fields.sql` 已执行
   - 检查字段是否存在

### 根据诊断结果执行的修复

#### 如果数据库没有数据：
```sql
-- 执行测试数据脚本
-- migrations/029_test_daily_deals_data.sql
```

#### 如果 start_at 都是未来时间：
```sql
UPDATE home_daily_deals 
SET start_at = NOW() - INTERVAL '1 day'
WHERE start_at > NOW();
```

#### 如果 end_at 都是过去时间：
```sql
UPDATE home_daily_deals 
SET end_at = NULL  -- 设置为长期有效
WHERE end_at < NOW();
```

#### 如果 product_id 无效：
```sql
-- 删除无效记录
DELETE FROM home_daily_deals d
WHERE NOT EXISTS (
  SELECT 1 FROM products p WHERE p.id = d.product_id
);

-- 或更新为有效的 product_id
UPDATE home_daily_deals d
SET product_id = (SELECT id FROM products LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM products p WHERE p.id = d.product_id
);
```

#### 如果字段不存在：
```sql
-- 执行迁移脚本
-- migrations/028_fix_daily_deals_fields.sql
```

---

## 📊 调试日志解读指南

### 正常情况下的日志输出

```
========== [DailyDeals] 调试信息 ==========
[DailyDeals] 当前服务器时间 now: 2024-01-15T10:00:00.000Z
[DailyDeals] 筛选条件:
  - is_active = true
  - start_at <= 2024-01-15T10:00:00.000Z
  - (end_at IS NULL OR end_at >= 2024-01-15T10:00:00.000Z)
==========================================
[DailyDeals] 数据库实际数据（最近10条）:
[DailyDeals] 总记录数: 5
  [1] id=xxx, is_active=true, start_at=2024-01-01, end_at=NULL, ...
[DailyDeals] 查询后的原始数据条数 (allData): 3
[DailyDeals] 过滤 product 后剩余: 3 条
[DailyDeals] 过滤 end_at 后剩余: 3 条
[DailyDeals] 最终过滤后的数量: 3
==========================================
```

### 异常情况下的日志输出

#### 情况 A: 数据库没有数据
```
[DailyDeals] 数据库实际数据（最近10条）:
[DailyDeals] 总记录数: 0
[DailyDeals] 查询后的原始数据条数 (allData): 0
[DailyDeals] ⚠️ 警告：没有符合条件的特价商品！
```

#### 情况 B: start_at 都是未来时间
```
[DailyDeals] 数据库实际数据（最近10条）:
[DailyDeals] 总记录数: 5
  [1] id=xxx, start_at=2024-01-20 (未来时间)
[DailyDeals] 查询后的原始数据条数 (allData): 0  ← 这里为 0
```

#### 情况 C: end_at 都是过去时间
```
[DailyDeals] 查询后的原始数据条数 (allData): 5
[DailyDeals] 过滤 product 后剩余: 5 条
[DailyDeals] 过滤 end_at 后剩余: 0 条  ← 这里被过滤掉了
  [过滤] id=xxx: end_at=2024-01-10 < now=2024-01-15
```

#### 情况 D: product 数据缺失
```
[DailyDeals] 查询后的原始数据条数 (allData): 5
[DailyDeals] 过滤 product 后剩余: 0 条  ← 这里被过滤掉了
  [过滤] id=xxx: 没有 product 数据
```

---

## ✅ 验证修复是否成功

修复后，应该看到：

1. ✅ 控制台日志显示有数据通过所有过滤步骤
2. ✅ API 返回 `data` 数组不为空
3. ✅ 前端页面显示特价商品

---

## 📝 注意事项

- ⚠️ **不要删除任何字段**：所有修复都是增量式的
- ⚠️ **不要破坏首页结构**：只修复数据或查询逻辑
- ⚠️ **调试日志是临时的**：修复后可以移除详细日志，保留关键日志即可

---

**下一步**: 运行 API 请求，查看控制台日志，根据日志结果执行对应的修复方案。

