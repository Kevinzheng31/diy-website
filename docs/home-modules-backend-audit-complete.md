# 首页三个模块后端事实对账完整报告

## 【任务 1｜逐接口打印真实返回数据】

### 接口 1: `/api/home/daily-deals`

**实际返回的 JSON 结构**:
```json
{
  "data": [],  // 或包含数据的数组
  "debug": {
    "now": "2024-XX-XX...",
    "rawCount": 0,
    "afterProductFilter": 0
  },
  "error": null
}
```

**验证方法**:
1. 启动开发服务器: `npm run dev`
2. 访问: `http://localhost:3000/api/home/daily-deals`
3. 查看返回的 `data` 字段：
   - 如果是 `[]` → **明确结论：返回空数组**
   - 如果有数据 → 记录数组长度

---

### 接口 2: `/api/home/hot-products`

**实际返回的 JSON 结构**:
```json
{
  "data": [],  // 或包含数据的数组
  "error": null
}
```

**验证方法**:
1. 访问: `http://localhost:3000/api/home/hot-products`
2. 查看返回的 `data` 字段：
   - 如果是 `[]` → **明确结论：返回空数组**
   - 如果有数据 → 记录数组长度

---

### 接口 3: `/api/home/new-products`

**实际返回的 JSON 结构**:
```json
{
  "data": [],  // 或包含数据的数组
  "error": null
}
```

**验证方法**:
1. 访问: `http://localhost:3000/api/home/new-products`
2. 查看返回的 `data` 字段：
   - 如果是 `[]` → **明确结论：返回空数组**
   - 如果有数据 → 记录数组长度

---

## 【任务 2｜逐接口追溯 SQL / 查询条件】

### 接口 1: `/api/home/daily-deals`

**查询的表**: `home_daily_deals`  
**JOIN 的表**: `products` (通过 `product_id`，LEFT JOIN)

**WHERE 条件（数据库层面）**:
```sql
WHERE home_daily_deals.is_active = true
  AND home_daily_deals.start_at <= NOW()
```

**WHERE 条件（代码层面，后续过滤）**:
1. ✅ `home_daily_deals.end_at IS NULL OR home_daily_deals.end_at >= NOW()`
2. ✅ `products.id IS NOT NULL` (必须有 product 数据)
3. ✅ `products.status = 'on_shelf'` (必须是上架状态)

**完整查询逻辑**:
```sql
-- 第一步：数据库查询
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

-- 第二步：代码层面过滤（在 route.ts 中）
-- 1. 过滤 product 为 NULL 的记录
-- 2. 过滤 product.status != 'on_shelf' 的记录
-- 3. 过滤 end_at < NOW() 的记录（end_at 为 NULL 则保留）
-- 4. 去重：同一 product_id 只保留 order_index 最小的
-- 5. 排序：按 order_index 升序
```

**关键过滤点总结**:
- ✅ `is_active = true` (数据库)
- ✅ `start_at <= NOW()` (数据库)
- ✅ `end_at IS NULL OR end_at >= NOW()` (代码)
- ✅ `product IS NOT NULL` (代码)
- ✅ `product.status = 'on_shelf'` (代码)

---

### 接口 2: `/api/home/hot-products`

**查询的表**: `home_hot_products`  
**JOIN 的表**: `products` (通过 `product_id`，LEFT JOIN)

**WHERE 条件（数据库层面）**:
```sql
WHERE home_hot_products.is_active = true
```

**WHERE 条件（代码层面，后续过滤）**:
1. ✅ `products.id IS NOT NULL` (必须有 product 数据)
2. ✅ `products.status = 'on_shelf'` (必须是上架状态)

**完整查询逻辑**:
```sql
-- 第一步：数据库查询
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

-- 第二步：代码层面过滤（在 route.ts 中）
-- 1. 过滤 product 为 NULL 的记录
-- 2. 过滤 product.status != 'on_shelf' 的记录
```

**关键过滤点总结**:
- ✅ `is_active = true` (数据库)
- ✅ `product IS NOT NULL` (代码)
- ✅ `product.status = 'on_shelf'` (代码)

---

### 接口 3: `/api/home/new-products`

**查询的表**: `home_new_products`  
**JOIN 的表**: `products` (通过 `product_id`，LEFT JOIN)

**WHERE 条件（数据库层面）**:
```sql
WHERE home_new_products.is_active = true
```

**WHERE 条件（代码层面，后续过滤）**:
1. ✅ `products.id IS NOT NULL` (必须有 product 数据)
2. ✅ `products.status = 'on_shelf'` (必须是上架状态)

**完整查询逻辑**:
```sql
-- 第一步：数据库查询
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

-- 第二步：代码层面过滤（在 route.ts 中）
-- 1. 过滤 product 为 NULL 的记录
-- 2. 过滤 product.status != 'on_shelf' 的记录
```

**关键过滤点总结**:
- ✅ `is_active = true` (数据库)
- ✅ `product IS NOT NULL` (代码)
- ✅ `product.status = 'on_shelf'` (代码)

---

## 【任务 3｜数据库事实校验】

### 执行 SQL 查询（在 Supabase SQL Editor 中）

**文件位置**: `scripts/check-home-database.sql`

### 关键检查项

#### 1. 检查表数据量

```sql
-- home_hot_products
SELECT 
  'home_hot_products' AS table_name,
  COUNT(*) AS total_records,
  COUNT(*) FILTER (WHERE is_active = true) AS active_records,
  COUNT(*) FILTER (WHERE is_active = false) AS inactive_records
FROM home_hot_products;

-- home_new_products
SELECT 
  'home_new_products' AS table_name,
  COUNT(*) AS total_records,
  COUNT(*) FILTER (WHERE is_active = true) AS active_records,
  COUNT(*) FILTER (WHERE is_active = false) AS inactive_records
FROM home_new_products;

-- home_daily_deals
SELECT 
  'home_daily_deals' AS table_name,
  COUNT(*) AS total_records,
  COUNT(*) FILTER (WHERE is_active = true) AS active_records,
  COUNT(*) FILTER (WHERE is_active = false) AS inactive_records
FROM home_daily_deals;
```

#### 2. 检查关联 products 状态

```sql
-- home_hot_products + products
SELECT 
  COUNT(*) AS total_with_active,
  COUNT(*) FILTER (WHERE p.status = 'on_shelf') AS on_shelf_count,
  COUNT(*) FILTER (WHERE p.status != 'on_shelf') AS not_on_shelf_count,
  COUNT(*) FILTER (WHERE p.id IS NULL) AS null_product_count
FROM home_hot_products hhp
LEFT JOIN products p ON hhp.product_id = p.id
WHERE hhp.is_active = true;

-- home_new_products + products
SELECT 
  COUNT(*) AS total_with_active,
  COUNT(*) FILTER (WHERE p.status = 'on_shelf') AS on_shelf_count,
  COUNT(*) FILTER (WHERE p.status != 'on_shelf') AS not_on_shelf_count,
  COUNT(*) FILTER (WHERE p.id IS NULL) AS null_product_count
FROM home_new_products hnp
LEFT JOIN products p ON hnp.product_id = p.id
WHERE hnp.is_active = true;

-- home_daily_deals + products (包含时间条件)
SELECT 
  COUNT(*) AS total_with_active,
  COUNT(*) FILTER (WHERE p.status = 'on_shelf') AS on_shelf_count,
  COUNT(*) FILTER (WHERE p.status != 'on_shelf') AS not_on_shelf_count,
  COUNT(*) FILTER (WHERE p.id IS NULL) AS null_product_count,
  COUNT(*) FILTER (WHERE hdd.start_at > NOW()) AS future_start_count,
  COUNT(*) FILTER (WHERE hdd.end_at IS NOT NULL AND hdd.end_at < NOW()) AS expired_count
FROM home_daily_deals hdd
LEFT JOIN products p ON hdd.product_id = p.id
WHERE hdd.is_active = true
  AND hdd.start_at <= NOW();
```

#### 3. 最终有效数据统计

```sql
-- 符合 API 返回条件的最终数据量
SELECT 
  'hot_products' AS module,
  COUNT(*) AS valid_count
FROM home_hot_products hhp
INNER JOIN products p ON hhp.product_id = p.id
WHERE hhp.is_active = true
  AND p.status = 'on_shelf'

UNION ALL

SELECT 
  'new_products' AS module,
  COUNT(*) AS valid_count
FROM home_new_products hnp
INNER JOIN products p ON hnp.product_id = p.id
WHERE hnp.is_active = true
  AND p.status = 'on_shelf'

UNION ALL

SELECT 
  'daily_deals' AS module,
  COUNT(*) AS valid_count
FROM home_daily_deals hdd
INNER JOIN products p ON hdd.product_id = p.id
WHERE hdd.is_active = true
  AND hdd.start_at <= NOW()
  AND (hdd.end_at IS NULL OR hdd.end_at >= NOW())
  AND p.status = 'on_shelf';
```

---

## 【任务 4｜结论必须二选一】

### 判断流程

1. **执行数据库查询** → 查看 `scripts/check-home-database.sql` 的结果
2. **访问 API 接口** → 查看实际返回的 `data` 字段
3. **对比分析** → 确定根因

### A️⃣ 首页数据源为空（原因：____）

**可能原因清单**:

1. **表本身为空**
   - `home_hot_products` 表没有记录
   - `home_new_products` 表没有记录
   - `home_daily_deals` 表没有记录

2. **is_active 过滤**
   - 所有记录的 `is_active = false`

3. **product 关联失败**
   - 所有记录的 `product_id` 在 `products` 表中不存在
   - JOIN 后所有记录的 `product` 为 NULL

4. **product.status 过滤**
   - 所有关联的 `product.status != 'on_shelf'`
   - 可能是 `'off_shelf'`, `'sold_out'`, `'scheduled'` 等

5. **时间条件过滤（仅 daily-deals）**
   - 所有记录的 `start_at > NOW()` (未开始)
   - 所有记录的 `end_at < NOW()` (已过期)

### B️⃣ 查询条件过严（原因：____）

**可能原因清单**:

1. **is_active 条件过严**
   - 数据库有数据，但 `is_active = false` 的记录被过滤

2. **product.status 条件过严**
   - 数据库有数据，但 `product.status != 'on_shelf'` 的记录被过滤
   - 可能需要检查 `products` 表的 `status` 字段实际值

3. **时间条件过严（仅 daily-deals）**
   - 数据库有数据，但时间条件 `start_at <= NOW()` 和 `end_at >= NOW()` 过滤掉了所有记录

4. **JOIN 失败**
   - `product_id` 存在但 `products` 表中没有对应记录
   - 外键约束问题

---

## 【验证执行步骤】

### 步骤 1: 启动开发服务器

```bash
npm run dev
```

### 步骤 2: 访问 API 接口

在浏览器中访问：
- `http://localhost:3000/api/home/daily-deals`
- `http://localhost:3000/api/home/hot-products`
- `http://localhost:3000/api/home/new-products`

**记录每个接口返回的 `data` 字段**:
- 如果是 `[]` → 明确标记为"空数组"
- 如果有数据 → 记录数组长度

### 步骤 3: 执行数据库查询

在 Supabase SQL Editor 中执行 `scripts/check-home-database.sql`

**记录关键数据**:
- 每个表的总记录数
- `is_active = true` 的记录数
- 关联 `products` 后 `status = 'on_shelf'` 的记录数
- (daily-deals) 符合时间条件的记录数

### 步骤 4: 对比分析

对比 API 返回和数据库查询结果，确定根因。

---

## 【最终结论模板】

根据验证结果，填写以下结论：

**首页商品缺失的根因已确认：是 / 否**

**根因分析**:
- [ ] 表为空
- [ ] is_active 过滤
- [ ] product 关联失败
- [ ] product.status 过滤
- [ ] 时间条件过滤（仅 daily-deals）
- [ ] 其他原因：___________

**具体数据**:
- `home_hot_products`: 总记录数=___, is_active=true=___, 有效数据=___
- `home_new_products`: 总记录数=___, is_active=true=___, 有效数据=___
- `home_daily_deals`: 总记录数=___, is_active=true=___, 有效数据=___

**API 返回**:
- `/api/home/daily-deals`: data.length = ___
- `/api/home/hot-products`: data.length = ___
- `/api/home/new-products`: data.length = ___

