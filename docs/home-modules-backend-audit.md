# 首页三个模块后端事实对账报告

## 【任务 1｜逐接口打印真实返回数据】

### 接口 1: `/api/home/daily-deals`

**查询表**: `home_daily_deals`  
**JOIN 表**: `products` (通过 `product_id`)

**WHERE 条件完整展开**:
```sql
WHERE home_daily_deals.is_active = true
  AND home_daily_deals.start_at <= NOW()
  AND (home_daily_deals.end_at IS NULL OR home_daily_deals.end_at >= NOW())
```

**后续过滤条件**（代码层面）:
1. 必须有 `product` 数据（JOIN 成功）
2. `product.status = 'on_shelf'`（过滤下架商品）
3. 去重：同一 `product_id` 只保留 `order_index` 最小的
4. 排序：按 `order_index` 升序

**实际返回**: 需要运行测试脚本验证

---

### 接口 2: `/api/home/hot-products`

**查询表**: `home_hot_products`  
**JOIN 表**: `products` (通过 `product_id`)

**WHERE 条件完整展开**:
```sql
WHERE home_hot_products.is_active = true
```

**后续过滤条件**（代码层面）:
1. 必须有 `product` 数据（JOIN 成功）
2. `product.status = 'on_shelf'`（过滤下架商品）

**排序**: `ORDER BY order_index ASC`

**实际返回**: 需要运行测试脚本验证

---

### 接口 3: `/api/home/new-products`

**查询表**: `home_new_products`  
**JOIN 表**: `products` (通过 `product_id`)

**WHERE 条件完整展开**:
```sql
WHERE home_new_products.is_active = true
```

**后续过滤条件**（代码层面）:
1. 必须有 `product` 数据（JOIN 成功）
2. `product.status = 'on_shelf'`（过滤下架商品）

**排序**: `ORDER BY order_index ASC`

**实际返回**: 需要运行测试脚本验证

---

## 【任务 2｜逐接口追溯 SQL / 查询条件】

### 接口 1: `/api/home/daily-deals`

**完整 SQL 逻辑**:
```sql
-- 第一步：查询基础数据
SELECT 
  home_daily_deals.*,
  products.id,
  products.name,
  products.image_url,
  products.price_current,
  products.price_original,
  products.status,
  products.stock
FROM home_daily_deals
LEFT JOIN products ON home_daily_deals.product_id = products.id
WHERE home_daily_deals.is_active = true
  AND home_daily_deals.start_at <= NOW()
ORDER BY home_daily_deals.order_index ASC;

-- 第二步：代码层面过滤
-- 1. 过滤掉 product 为 NULL 的记录
-- 2. 过滤掉 product.status != 'on_shelf' 的记录
-- 3. 手动过滤：end_at IS NULL OR end_at >= NOW()
-- 4. 去重：同一 product_id 只保留 order_index 最小的
-- 5. 排序：按 order_index 升序
```

**关键过滤点**:
- ✅ `is_active = true`
- ✅ `start_at <= NOW()`
- ✅ `end_at IS NULL OR end_at >= NOW()` (代码层面)
- ✅ `product.status = 'on_shelf'` (代码层面)
- ✅ 必须有 `product` 数据

---

### 接口 2: `/api/home/hot-products`

**完整 SQL 逻辑**:
```sql
-- 第一步：查询基础数据
SELECT 
  home_hot_products.*,
  products.id,
  products.name,
  products.image_url,
  products.price_current,
  products.price_original,
  products.status,
  products.stock
FROM home_hot_products
LEFT JOIN products ON home_hot_products.product_id = products.id
WHERE home_hot_products.is_active = true
ORDER BY home_hot_products.order_index ASC;

-- 第二步：代码层面过滤
-- 1. 过滤掉 product 为 NULL 的记录
-- 2. 过滤掉 product.status != 'on_shelf' 的记录
```

**关键过滤点**:
- ✅ `is_active = true`
- ✅ `product.status = 'on_shelf'` (代码层面)
- ✅ 必须有 `product` 数据

---

### 接口 3: `/api/home/new-products`

**完整 SQL 逻辑**:
```sql
-- 第一步：查询基础数据
SELECT 
  home_new_products.*,
  products.id,
  products.name,
  products.image_url,
  products.price_current,
  products.price_original,
  products.status,
  products.stock
FROM home_new_products
LEFT JOIN products ON home_new_products.product_id = products.id
WHERE home_new_products.is_active = true
ORDER BY home_new_products.order_index ASC;

-- 第二步：代码层面过滤
-- 1. 过滤掉 product 为 NULL 的记录
-- 2. 过滤掉 product.status != 'on_shelf' 的记录
```

**关键过滤点**:
- ✅ `is_active = true`
- ✅ `product.status = 'on_shelf'` (代码层面)
- ✅ 必须有 `product` 数据

---

## 【任务 3｜数据库事实校验】

### 执行步骤

1. **在 Supabase SQL Editor 中执行**: `scripts/check-home-database.sql`

2. **检查项**:
   - ✅ `home_hot_products` 表是否为空
   - ✅ `home_new_products` 表是否为空
   - ✅ `home_daily_deals` 表是否为空
   - ✅ 是否存在 `is_active = false` 的情况
   - ✅ 关联的 `products` 表记录是否存在
   - ✅ 关联的 `products.status` 是否为 `'on_shelf'`

### 关键 SQL 查询

```sql
-- 检查表数据量
SELECT COUNT(*) FROM home_hot_products;
SELECT COUNT(*) FROM home_new_products;
SELECT COUNT(*) FROM home_daily_deals;

-- 检查 is_active 状态
SELECT 
  COUNT(*) FILTER (WHERE is_active = true) AS active_count,
  COUNT(*) FILTER (WHERE is_active = false) AS inactive_count
FROM home_hot_products;

-- 检查关联 products 状态
SELECT 
  COUNT(*) AS total,
  COUNT(*) FILTER (WHERE p.status = 'on_shelf') AS on_shelf_count
FROM home_hot_products hhp
LEFT JOIN products p ON hhp.product_id = p.id
WHERE hhp.is_active = true;
```

---

## 【任务 4｜结论必须二选一】

### 待验证后填写

**A️⃣ 首页数据源为空（原因：____）**

可能原因：
- 数据库表中没有记录
- 所有记录的 `is_active = false`
- 所有记录关联的 `product` 不存在
- 所有记录关联的 `product.status != 'on_shelf'`
- (daily-deals) 所有记录的 `start_at > NOW()` 或 `end_at < NOW()`

**B️⃣ 查询条件过严（原因：____）**

可能原因：
- `is_active = true` 过滤掉了所有数据
- `product.status = 'on_shelf'` 过滤掉了所有数据
- (daily-deals) 时间条件 `start_at <= NOW()` 和 `end_at >= NOW()` 过滤掉了所有数据
- JOIN 失败导致所有记录的 `product` 为 NULL

---

## 【执行验证】

### 步骤 1: 运行 API 测试脚本

```bash
node scripts/check-home-apis.js
```

### 步骤 2: 在 Supabase SQL Editor 中执行

执行文件: `scripts/check-home-database.sql`

### 步骤 3: 对比结果

对比 API 返回的数据和数据库实际数据，确定根因。

---

## 【最终结论】

**首页商品缺失的根因已确认：是 / 否**

（待执行验证后填写）

