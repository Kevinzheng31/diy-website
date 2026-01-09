# 今日特价模块修复指南

> **问题**: API 返回 0 条数据  
> **状态**: 已添加调试日志，待诊断

---

## ✅ 已完成的调试准备工作

1. ✅ **API 调试日志已添加** (`app/api/home/daily-deals/route.ts`)
   - 打印筛选条件和当前时间
   - 打印数据库实际数据（最近10条）
   - 打印每个过滤步骤的数据条数
   - 打印被过滤掉的记录及原因

2. ✅ **诊断分析文档已创建** (`docs/daily-deals-debug-analysis.md`)

---

## 🔍 诊断步骤

### 第一步：运行 API 并查看日志

1. 访问首页或直接调用 `/api/home/daily-deals`
2. 查看服务器控制台（不是浏览器控制台）
3. 查找所有 `[DailyDeals]` 开头的日志

### 第二步：根据日志判断问题

查看日志中的关键信息：

```
[DailyDeals] 数据库实际数据（最近10条）: 总记录数: X
[DailyDeals] 查询后的原始数据条数 (allData): X
[DailyDeals] 过滤 product 后剩余: X 条
[DailyDeals] 过滤 end_at 后剩余: X 条
[DailyDeals] 最终过滤后的数量: X
```

---

## 🎯 原因分析 + 修复方案

### 情况 1: 数据库没有数据

**症状**: 
```
[DailyDeals] 总记录数: 0
[DailyDeals] 查询后的原始数据条数 (allData): 0
```

**修复方案**:
```sql
-- 执行测试数据脚本
-- migrations/029_test_daily_deals_data.sql

-- 或手动插入数据
INSERT INTO home_daily_deals (product_id, order_index, is_active, start_at, end_at)
SELECT id, 1, true, NOW() - INTERVAL '1 day', NULL
FROM products
LIMIT 4;
```

---

### 情况 2: start_at 都是未来时间

**症状**:
```
[DailyDeals] 总记录数: 5
[DailyDeals] 查询后的原始数据条数 (allData): 0  ← 关键
日志显示: start_at=2024-01-20 (未来时间)
```

**原因**: 所有记录的 `start_at > 当前时间`，被 `.lte('start_at', now)` 过滤掉

**修复方案**:
```sql
UPDATE home_daily_deals 
SET start_at = NOW() - INTERVAL '1 day'
WHERE start_at > NOW();
```

---

### 情况 3: end_at 都是过去时间

**症状**:
```
[DailyDeals] 查询后的原始数据条数 (allData): 5
[DailyDeals] 过滤 product 后剩余: 5 条
[DailyDeals] 过滤 end_at 后剩余: 0 条  ← 关键
日志显示: [过滤] id=xxx: end_at=2024-01-10 < now=2024-01-15
```

**原因**: 所有记录的 `end_at < 当前时间`，被时间过滤逻辑过滤掉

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

### 情况 4: product 数据缺失

**症状**:
```
[DailyDeals] 查询后的原始数据条数 (allData): 5
[DailyDeals] 过滤 product 后剩余: 0 条  ← 关键
日志显示: [过滤] id=xxx: 没有 product 数据
```

**原因**: JOIN `products` 表失败，`deal.product` 为 `null`

**修复方案**:
```sql
-- 检查无效的 product_id
SELECT d.id, d.product_id, p.id as product_exists
FROM home_daily_deals d
LEFT JOIN products p ON d.product_id = p.id
WHERE p.id IS NULL;

-- 删除无效记录
DELETE FROM home_daily_deals d
WHERE NOT EXISTS (
  SELECT 1 FROM products p WHERE p.id = d.product_id
);

-- 或更新为有效的 product_id（如果有产品数据）
UPDATE home_daily_deals d
SET product_id = (SELECT id FROM products LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM products p WHERE p.id = d.product_id
)
AND EXISTS (SELECT 1 FROM products LIMIT 1);
```

---

### 情况 5: is_active 为 false

**症状**:
```
[DailyDeals] 总记录数: 5
日志显示: is_active=false
[DailyDeals] 查询后的原始数据条数 (allData): 0  ← 关键
```

**原因**: 所有记录的 `is_active = false`，被 `.eq('is_active', true)` 过滤掉

**修复方案**:
```sql
UPDATE home_daily_deals 
SET is_active = true
WHERE is_active = false;
```

---

### 情况 6: 字段不存在（迁移脚本未执行）

**症状**:
```
[DailyDeals] 调试查询错误: column "start_at" does not exist
或
[DailyDeals] query error: column "order_index" does not exist
```

**原因**: 迁移脚本 `028_fix_daily_deals_fields.sql` 未执行

**修复方案**:
```sql
-- 执行迁移脚本
-- migrations/028_fix_daily_deals_fields.sql

-- 或手动检查字段
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'home_daily_deals'
ORDER BY ordinal_position;
```

---

## 📋 快速修复清单

根据日志结果，执行对应的 SQL：

| 日志显示 | 问题 | SQL 修复 |
|---------|------|---------|
| `总记录数: 0` | 没有数据 | 执行 `029_test_daily_deals_data.sql` |
| `allData: 0` 且 `start_at` 是未来时间 | start_at 未来 | `UPDATE ... SET start_at = NOW() - INTERVAL '1 day' WHERE start_at > NOW()` |
| `过滤 end_at 后剩余: 0` | end_at 过去 | `UPDATE ... SET end_at = NULL WHERE end_at < NOW()` |
| `过滤 product 后剩余: 0` | product 缺失 | 删除无效记录或更新 product_id |
| `allData: 0` 且 `is_active=false` | 已禁用 | `UPDATE ... SET is_active = true WHERE is_active = false` |
| 字段不存在错误 | 迁移未执行 | 执行 `028_fix_daily_deals_fields.sql` |

---

## ✅ 验证修复成功

修复后，重新访问 API，应该看到：

1. ✅ `[DailyDeals] 最终过滤后的数量: X` (X > 0)
2. ✅ API 返回 `{ data: [...], error: null }` 且 `data.length > 0`
3. ✅ 前端页面显示特价商品

---

## 🔧 后续优化（可选）

修复问题后，可以：

1. **移除详细调试日志**（保留关键日志即可）
2. **添加数据验证**（防止未来再次出现类似问题）
3. **创建后台管理页面**（方便管理特价商品）

---

**下一步**: 
1. 运行 API 请求
2. 查看控制台日志
3. 根据日志执行对应的 SQL 修复
4. 验证修复成功

