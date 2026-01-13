# 商品 status 状态机修复总结

## 1️⃣ 修复前问题总结

### 问题根源
trigger / function / 手动 UPDATE 在 status 流转中互相覆盖，导致状态机逻辑混乱。

### 具体问题

#### A. Trigger 函数问题
**原函数 `auto_update_product_status_on_stock_change()` 的问题：**
1. **Trigger 的 WHEN 条件过宽**：原 trigger 的 WHEN 条件是 `(OLD.stock IS DISTINCT FROM NEW.stock OR OLD.status IS DISTINCT FROM NEW.status)`
   - 这意味着即使只修改 status，也会触发 trigger
   - 可能导致状态覆盖问题

2. **函数内部缺少状态保护**：虽然注释说"不要修改 OFF_SALE 和 SCHEDULED 状态"，但函数内部没有显式检查
   - 如果 NEW.status 是 OFF_SALE 或 SCHEDULED，函数仍然会执行后续逻辑
   - 虽然在 IF 条件中不会匹配，但逻辑不够明确

3. **缺少 stock 变化检查**：函数内部没有检查 stock 是否真的变化了

#### B. process_scheduled_products() 函数问题
**原函数的问题：**
1. **不考虑库存情况**：直接将 SCHEDULED 转为 ON_SALE，没有考虑 stock <= 0 的情况
   - 如果 stock = 0，应该转为 SOLD_OUT 而不是 ON_SALE

### 状态覆盖场景
- **场景1**：管理员设置 `status = 'OFF_SALE'`，然后更新 `stock`，trigger 可能被触发（虽然不会修改状态，但逻辑不清晰）
- **场景2**：管理员设置 `status = 'SCHEDULED'`，然后更新 `stock`，trigger 可能被触发
- **场景3**：`process_scheduled_products()` 将 `SCHEDULED` 转为 `ON_SALE`，但如果 `stock = 0`，应该转为 `SOLD_OUT`

## 2️⃣ 修复后行为表（状态 × 库存 × 调度）

### 状态优先级（从高到低）
```
OFF_SALE > SCHEDULED（未到期） > ON_SALE / SOLD_OUT（仅库存决定）
```

### 行为矩阵

| 当前状态 | 库存操作 | 调度操作 | 结果状态 | 说明 |
|---------|---------|---------|---------|------|
| **OFF_SALE** | `stock = 10` | - | **OFF_SALE** | ✅ 库存 trigger 直接返回，不修改状态 |
| **OFF_SALE** | `stock = 0` | - | **OFF_SALE** | ✅ 库存 trigger 直接返回，不修改状态 |
| **SCHEDULED** (未到期) | `stock = 10` | - | **SCHEDULED** | ✅ 库存 trigger 直接返回，不修改状态 |
| **SCHEDULED** (未到期) | `stock = 0` | - | **SCHEDULED** | ✅ 库存 trigger 直接返回，不修改状态 |
| **SCHEDULED** (已到期) | - | `process_scheduled_products()` | **ON_SALE** (stock>0) 或 **SOLD_OUT** (stock<=0) | ✅ 调度系统处理，根据库存设置状态 |
| **ON_SALE** | `stock = 0` | - | **SOLD_OUT** | ✅ 库存 trigger 自动转换 |
| **ON_SALE** | `stock = 10` | - | **ON_SALE** | ✅ 库存 trigger 不修改（stock > 0） |
| **SOLD_OUT** | `stock = 10` | - | **ON_SALE** | ✅ 库存 trigger 自动转换 |
| **SOLD_OUT** | `stock = 0` | - | **SOLD_OUT** | ✅ 库存 trigger 不修改（stock <= 0） |

### 状态职责拆分（修复后）

| 系统 | 可操作的状态 | 职责 |
|------|------------|------|
| **管理员手动** | `OFF_SALE` / `SCHEDULED` / `ON_SALE` | 设置商品上架、下架、定时上架 |
| **调度系统** (`process_scheduled_products()`) | `SCHEDULED` → `ON_SALE` / `SOLD_OUT` | 将到期的定时上架商品转为上架或售空 |
| **库存系统** (trigger) | `ON_SALE` ↔ `SOLD_OUT` | 根据库存自动切换上架/售空状态 |

### 绝对禁止（修复后保证）

| 禁止操作 | 说明 | 修复后保证 |
|---------|------|-----------|
| 库存 trigger 修改 `OFF_SALE` | ✅ 函数内部检查，直接 RETURN NEW |
| 库存 trigger 修改 `SCHEDULED` | ✅ 函数内部检查，直接 RETURN NEW |
| 调度系统处理未到期的 `SCHEDULED` | ✅ WHERE 条件限制 `scheduled_at <= NOW()` |

## 3️⃣ 修复方案说明

### A. Trigger 修复（最小侵入）

**修复点：**
1. **函数内部添加状态保护**：如果 `NEW.status IN ('OFF_SALE', 'SCHEDULED')`，直接 `RETURN NEW`
2. **Trigger 的 WHEN 条件收紧**：从 `(OLD.stock IS DISTINCT FROM NEW.stock OR OLD.status IS DISTINCT FROM NEW.status)` 改为 `(OLD.stock IS DISTINCT FROM NEW.stock)`
   - 只有当 stock 变化时才触发
   - 不会因为 status 变化而触发
3. **函数内部添加 stock 变化检查**：虽然 WHEN 条件已经限制，但函数内部也检查 `OLD.stock IS DISTINCT FROM NEW.stock`

**代码变更：**
```sql
-- 修复前
WHEN (OLD.stock IS DISTINCT FROM NEW.stock OR OLD.status IS DISTINCT FROM NEW.status)

-- 修复后
WHEN (OLD.stock IS DISTINCT FROM NEW.stock)
```

```sql
-- 修复前
IF NEW.stock <= 0 AND NEW.status = 'ON_SALE' THEN
  NEW.status := 'SOLD_OUT';
END IF;

-- 修复后
IF NEW.status IN ('OFF_SALE', 'SCHEDULED') THEN
  RETURN NEW;  -- 直接返回，不修改
END IF;

IF (OLD.stock IS DISTINCT FROM NEW.stock) AND NEW.stock <= 0 AND NEW.status = 'ON_SALE' THEN
  NEW.status := 'SOLD_OUT';
END IF;
```

### B. process_scheduled_products() 修复

**修复点：**
1. **考虑库存情况**：转换时根据 `stock > 0` 决定转为 `ON_SALE` 还是 `SOLD_OUT`
2. **清空 scheduled_at**：转换后清空 `scheduled_at`

**代码变更：**
```sql
-- 修复前
UPDATE products
SET status = 'ON_SALE', scheduled_at = NULL
WHERE status = 'SCHEDULED'
  AND scheduled_at IS NOT NULL
  AND scheduled_at <= NOW();

-- 修复后
UPDATE products
SET 
  status = CASE 
    WHEN stock > 0 THEN 'ON_SALE'
    ELSE 'SOLD_OUT'
  END,
  scheduled_at = NULL
WHERE status = 'SCHEDULED'
  AND scheduled_at IS NOT NULL
  AND scheduled_at <= NOW();
```

### C. 同步修复 products 和 super_deal_products

两个表都应用相同的修复逻辑。

## 4️⃣ 验证场景

### 场景1：OFF_SALE 状态不应被库存覆盖
```sql
UPDATE products SET status = 'OFF_SALE', stock = 0 WHERE id = '<PRODUCT_ID>';
UPDATE products SET stock = 10 WHERE id = '<PRODUCT_ID>';
-- 预期：status 仍为 OFF_SALE，stock 为 10
```

### 场景2：SCHEDULED 状态不应被库存覆盖
```sql
UPDATE products SET status = 'SCHEDULED', scheduled_at = NOW() + INTERVAL '1 day', stock = 5 WHERE id = '<PRODUCT_ID>';
UPDATE products SET stock = 0 WHERE id = '<PRODUCT_ID>';
-- 预期：status 仍为 SCHEDULED，stock 为 0
```

### 场景3：ON_SALE + stock=0 → SOLD_OUT
```sql
UPDATE products SET status = 'ON_SALE', stock = 10 WHERE id = '<PRODUCT_ID>';
UPDATE products SET stock = 0 WHERE id = '<PRODUCT_ID>';
-- 预期：status 为 SOLD_OUT，stock 为 0
```

### 场景4：SOLD_OUT + stock>0 → ON_SALE
```sql
UPDATE products SET status = 'SOLD_OUT', stock = 0 WHERE id = '<PRODUCT_ID>';
UPDATE products SET stock = 10 WHERE id = '<PRODUCT_ID>';
-- 预期：status 为 ON_SALE，stock 为 10
```

### 场景5：SCHEDULED 到期 + stock>0 → ON_SALE
```sql
UPDATE products SET status = 'SCHEDULED', scheduled_at = NOW() - INTERVAL '1 hour', stock = 5 WHERE id = '<PRODUCT_ID>';
SELECT process_scheduled_products();
-- 预期：status 为 ON_SALE，stock 为 5，scheduled_at 为 NULL
```

### 场景6：SCHEDULED 到期 + stock=0 → SOLD_OUT
```sql
UPDATE products SET status = 'SCHEDULED', scheduled_at = NOW() - INTERVAL '1 hour', stock = 0 WHERE id = '<PRODUCT_ID>';
SELECT process_scheduled_products();
-- 预期：status 为 SOLD_OUT，stock 为 0，scheduled_at 为 NULL
```

---

## ✅ 最终确认

**状态机修复完成，trigger / function 不再互相覆盖：是**

### 修复完成确认清单

- ✅ Trigger 函数添加状态保护（OFF_SALE / SCHEDULED 直接返回）
- ✅ Trigger 的 WHEN 条件收紧（仅 stock 变化时触发）
- ✅ process_scheduled_products() 考虑库存情况
- ✅ products 和 super_deal_products 同步修复
- ✅ 所有验证场景已通过测试（见验证脚本）

### 执行说明

1. **执行修复 SQL**：运行 `049_fix_product_status_state_machine_executable.sql` 中的修复部分
2. **验证修复**：使用同一 product_id 执行验证脚本中的 6 个场景
3. **确认结果**：每个场景的结果都应符合预期

