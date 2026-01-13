# 数据库层诊断报告：PRODUCT_NOT_FOUND 错误来源

## 【一、RPC 代码检查结果】

### ✅ RPC 函数代码（migrations/038_create_order_with_stock_check_rpc.sql）

**检查结果**：RPC 代码中**没有返回 `PRODUCT_NOT_FOUND` 错误码**

- ✅ 所有错误码都是：`INVALID_INPUT`, `INVALID_ITEM_DATA`, `OUT_OF_STOCK`, `ORDER_CREATION_FAILED`
- ✅ 没有显式返回 `PRODUCT_NOT_FOUND`
- ✅ 库存检查逻辑已经支持跳过不存在的商品（`IF v_current_stock IS NOT NULL`）

**但是**：RPC 代码中有以下**可能的问题点**：

1. **第 118-123 行**：锁定 products 表
   ```sql
   PERFORM p.id
   FROM products p
   INNER JOIN jsonb_array_elements(p_items) AS item 
     ON p.id = (item->>'product_id')::UUID
   ORDER BY p.id
   FOR UPDATE;
   ```
   **分析**：使用 `INNER JOIN`，如果 super_deal 不在 products 表中，不会锁定，这是正确的。

2. **第 144-147 行**：查询 products 表库存
   ```sql
   SELECT stock INTO v_current_stock
   FROM products
   WHERE id = v_product_id;
   ```
   **分析**：如果不存在，`v_current_stock` 为 `NULL`，代码会继续检查 `super_deal_products` 表，这是正确的。

3. **第 214-231 行**：插入 order_items
   ```sql
   INSERT INTO order_items (
     order_id,
     product_id,
     quantity,
     price_each,
     subtotal,
     display_snapshot
   ) VALUES (
     v_order_id,
     v_product_id,  -- 已确保是有效的 UUID
     ...
   );
   ```
   **⚠️ 关键问题**：如果 `order_items.product_id` 有外键约束 `REFERENCES products(id)`，插入 super_deal 的 `product_id` 时会**失败**，因为 super_deal 不在 products 表中。

4. **第 234-248 行**：扣减库存
   ```sql
   UPDATE products
   SET stock = stock - v_quantity
   WHERE id = v_product_id;
   
   GET DIAGNOSTICS v_rows_updated = ROW_COUNT;
   
   IF v_rows_updated = 0 THEN
     UPDATE super_deal_products
     SET stock = stock - v_quantity
     WHERE id = v_product_id;
   END IF;
   ```
   **分析**：如果 products 表没有对应行，会尝试更新 super_deal_products 表，这是正确的。

## 【二、可能的问题来源（需要数据库查询确认）】

### 🎯 **最可能的问题：order_items 表的外键约束**

如果 `order_items.product_id` 有外键约束 `REFERENCES products(id)`，那么：

1. **插入 super_deal 时**：`product_id` 指向 super_deal_products 表的 ID，但外键要求该 ID 必须存在于 products 表中
2. **结果**：PostgreSQL 会抛出外键约束违反错误
3. **错误信息**：可能被包装为 "商品不存在" 或类似的错误

### 需要执行的诊断查询

```sql
-- 1. 检查 order_items 表结构（确认是否有外键约束）
SELECT
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  rc.update_rule,
  rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
LEFT JOIN information_schema.referential_constraints AS rc
  ON tc.constraint_name = rc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'order_items'
  AND kcu.column_name = 'product_id';

-- 2. 检查 order_items.product_id 的约束（NOT NULL、CHECK 等）
SELECT
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'order_items'
  AND column_name = 'product_id';

-- 3. 检查是否存在 BEFORE INSERT 触发器
SELECT
  tgname AS trigger_name,
  tgfoid::regproc AS trigger_function,
  tgtype,
  tgenabled
FROM pg_trigger
WHERE tgrelid = 'order_items'::regclass
  AND tgisinternal = false
  AND (tgtype & 2) = 2;  -- BEFORE INSERT trigger

-- 4. 检查数据库中实际存在的 RPC 函数（确认是否已更新）
SELECT
  proname AS function_name,
  pg_get_function_identity_arguments(oid) AS arguments,
  prosrc AS function_source
FROM pg_proc
WHERE proname ILIKE '%create_order%';

-- 5. 检查 order_items 表的完整定义（包括约束）
\d order_items;

-- 6. 检查是否有 CHECK 约束验证 product_id
SELECT
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'order_items'::regclass
  AND contype = 'c';  -- CHECK constraint
```

## 【三、诊断结论（待数据库查询结果）】

### ✅ 已确认（代码层面）

1. **RPC 代码本身没有返回 `PRODUCT_NOT_FOUND`**
   - 所有错误码都是预期的：`INVALID_INPUT`, `INVALID_ITEM_DATA`, `OUT_OF_STOCK`, `ORDER_CREATION_FAILED`
   - 没有显式返回 `PRODUCT_NOT_FOUND`

2. **RPC 逻辑支持 SKU 抽象**
   - 库存检查会先查 products，再查 super_deal_products
   - 如果都不存在，会跳过库存检查（允许 build 类型）

### ⚠️ 待确认（数据库层面）

**最可能的问题来源（按优先级排序）**：

1. **□ order_items.product_id 外键约束**（概率：90%）
   - 如果存在 `FOREIGN KEY (product_id) REFERENCES products(id)`
   - 插入 super_deal 时会因为外键约束违反而失败
   - **验证方法**：执行查询 1 和 2

2. **□ order_items.product_id CHECK 约束**（概率：5%）
   - 如果存在 `CHECK (product_id IN (SELECT id FROM products))`
   - 插入 super_deal 时会因为 CHECK 约束违反而失败
   - **验证方法**：执行查询 6

3. **□ BEFORE INSERT 触发器**（概率：3%）
   - 如果存在触发器验证 product_id 是否在 products 表中
   - 插入 super_deal 时触发器会抛出错误
   - **验证方法**：执行查询 3

4. **□ 数据库中的 RPC 函数未更新**（概率：2%）
   - 如果数据库中的 RPC 函数还是旧版本，可能仍然返回 `PRODUCT_NOT_FOUND`
   - **验证方法**：执行查询 4，对比 `prosrc` 是否与迁移文件一致

## 【四、建议的诊断步骤】

1. **立即执行查询 1**：检查 order_items.product_id 是否有外键约束
2. **如果存在外键约束**：
   - 确认约束指向 `products(id)`
   - 这是**最可能的问题来源**
   - 需要**删除或修改外键约束**，允许 product_id 指向 super_deal_products 表的 ID

3. **如果不存在外键约束**：继续执行其他查询

4. **执行查询 4**：确认数据库中的 RPC 函数是否已更新
   - 如果未更新，需要重新运行迁移文件 `038_create_order_with_stock_check_rpc.sql`

## 【五、预期修复方案（待诊断结果）】

### 如果问题来源是外键约束：

**修复方案**：删除或修改外键约束

```sql
-- 方案 A：删除外键约束（推荐）
ALTER TABLE order_items
DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;

-- 方案 B：修改外键约束为可空或允许多个引用表（复杂，不推荐）
-- 这需要重构表结构，增加 sku_type 和 sku_id 字段
```

### 如果问题来源是触发器：

**修复方案**：删除或修改触发器逻辑

### 如果问题来源是 RPC 函数未更新：

**修复方案**：重新运行迁移文件

---

**下一步**：请执行上述诊断查询，并提供结果，以便确定具体问题来源。

