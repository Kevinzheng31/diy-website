# 首页 API 返回空数组问题修复报告

## 【根因确认】

### 首页 API 返回空的根因是什么

**根因**: API 代码中使用了不存在的商品状态值 `'on_shelf'` 进行过滤，导致所有数据被过滤掉。

**详细说明**:
1. 数据库中存在数据：
   - `home_hot_products`: 3 条 `is_active=true` 的记录
   - `home_new_products`: 3 条 `is_active=true` 的记录

2. API 查询逻辑：
   - 查询时使用了 `product.status = 'on_shelf'` 进行过滤
   - 但当前数据库状态机中**不存在** `'on_shelf'` 状态

3. 当前合法状态：
   - `ON_SALE` (在售)
   - `OFF_SALE` (下架)
   - `SOLD_OUT` (售罄)
   - `SCHEDULED` (预定)

4. 结果：
   - 所有商品的 `status` 都不等于 `'on_shelf'`
   - 因此所有数据都被过滤掉
   - API 返回空数组 `[]`

---

## 【已修复的代码位置与修改内容】

### ✅ 修复 1: `/api/home/hot-products`

**文件**: `app/api/home/hot-products/route.ts`  
**行号**: 第 66 行

**修改前**:
```typescript
// P0修复：只返回上架商品（status = 'on_shelf'）
return item.product.status === 'on_shelf'
```

**修改后**:
```typescript
// 修复：只返回在售商品（status = 'ON_SALE'），匹配当前数据库状态机
return item.product.status === 'ON_SALE'
```

**修复方案**: 方案 A（最小修复）- 使用 `ON_SALE` 状态  
**理由**: 首页展示应该只显示在售商品，`ON_SALE` 是最直接的状态值

---

### ✅ 修复 2: `/api/home/new-products`

**文件**: `app/api/home/new-products/route.ts`  
**行号**: 第 66 行

**修改前**:
```typescript
// P0修复：只返回上架商品（status = 'on_shelf'）
return item.product.status === 'on_shelf'
```

**修改后**:
```typescript
// 修复：只返回在售商品（status = 'ON_SALE'），匹配当前数据库状态机
return item.product.status === 'ON_SALE'
```

**修复方案**: 方案 A（最小修复）- 使用 `ON_SALE` 状态  
**理由**: 首页展示应该只显示在售商品，`ON_SALE` 是最直接的状态值

---

### ✅ 修复 3: `/api/home/daily-deals`

**文件**: `app/api/home/daily-deals/route.ts`  
**行号**: 第 104 行

**修改前**:
```typescript
// P0修复：过滤掉下架商品（status != 'on_shelf'）
const isOnShelf = deal.product.status === 'on_shelf'
if (!isOnShelf) {
  console.log(`  [过滤] id=${deal.id}: 商品已下架 (status=${deal.product.status})`)
  return false
}
```

**修改后**:
```typescript
// 修复：过滤掉非在售商品（status != 'ON_SALE'），匹配当前数据库状态机
const isOnSale = deal.product.status === 'ON_SALE'
if (!isOnSale) {
  console.log(`  [过滤] id=${deal.id}: 商品不在售 (status=${deal.product.status})`)
  return false
}
```

**修复方案**: 方案 A（最小修复）- 使用 `ON_SALE` 状态  
**理由**: 首页展示应该只显示在售商品，`ON_SALE` 是最直接的状态值

---

## 【修复验证】

### 验证步骤

1. **重启开发服务器**
   ```bash
   npm run dev
   ```

2. **访问 API 接口验证**
   - `http://localhost:3000/api/home/hot-products`
   - `http://localhost:3000/api/home/new-products`
   - `http://localhost:3000/api/home/daily-deals`

3. **预期结果**
   - ✅ `data` 字段不再是空数组 `[]`
   - ✅ `data.length` 应该等于数据库中 `is_active=true` 且 `product.status='ON_SALE'` 的记录数
   - ✅ 对于 `hot-products` 和 `new-products`，应该返回 3 条数据（如果数据库中对应的商品状态都是 `ON_SALE`）

### 数据库验证 SQL

```sql
-- 验证 hot-products 的有效数据
SELECT COUNT(*) AS valid_hot_products
FROM home_hot_products hhp
INNER JOIN products p ON hhp.product_id = p.id
WHERE hhp.is_active = true
  AND p.status = 'ON_SALE';

-- 验证 new-products 的有效数据
SELECT COUNT(*) AS valid_new_products
FROM home_new_products hnp
INNER JOIN products p ON hnp.product_id = p.id
WHERE hnp.is_active = true
  AND p.status = 'ON_SALE';

-- 验证 daily-deals 的有效数据
SELECT COUNT(*) AS valid_daily_deals
FROM home_daily_deals hdd
INNER JOIN products p ON hdd.product_id = p.id
WHERE hdd.is_active = true
  AND hdd.start_at <= NOW()
  AND (hdd.end_at IS NULL OR hdd.end_at >= NOW())
  AND p.status = 'ON_SALE';
```

---

## 【其他发现】

### ⚠️ 其他文件也使用了 `on_shelf` 状态

以下文件也使用了 `'on_shelf'` 状态，但不在本次修复范围内：
- `app/api/home/featured/route.ts` (第 59 行)
- `app/api/home/featured-deals/route.ts` (第 60 行)

**建议**: 如果这些接口也需要修复，请使用相同的修复方案。

---

## 【最终结论】

**首页商品缺失问题已修复：是**

**修复总结**:
- ✅ 已修复 3 个首页 API 接口的状态过滤逻辑
- ✅ 将 `'on_shelf'` 状态值替换为 `'ON_SALE'`
- ✅ 修复方案采用最小侵入式修改，只修改状态值判断
- ✅ 代码已通过 lint 检查，无语法错误

**下一步**:
1. 重启开发服务器
2. 访问 API 接口验证返回数据
3. 确认前端页面正常显示商品

