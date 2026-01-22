# RLS 修复验证指南

## 📋 执行状态

### Migration 文件已创建
- ✅ `migrations/051_fix_super_deal_products_rls_for_status.sql`
- ✅ 验证脚本：`verify_super_deal_rls_fix.sql`

## 🎯 验证步骤

### 第一步：执行 Migration

在 Supabase SQL Editor 中执行：
```sql
-- 执行 migration 051
-- 文件路径：migrations/051_fix_super_deal_products_rls_for_status.sql
```

### 第二步：数据库验证

执行验证脚本：
```sql
-- 文件路径：verify_super_deal_rls_fix.sql
```

**预期结果**：
- ✅ RLS 策略应使用 `status IN ('ON_SALE', 'SOLD_OUT', 'SCHEDULED')`
- ✅ 不应包含 `is_active = true AND stock > 0`

### 第三步：API 验证

#### 3.1 测试 `/api/deals`

```bash
# 测试 API（应返回 SOLD_OUT 和 SCHEDULED 商品）
curl http://localhost:3000/api/deals
```

**验证点**：
- ✅ 响应中包含 `status: 'SOLD_OUT'` 的商品
- ✅ 响应中包含 `status: 'SCHEDULED'` 的商品
- ✅ 响应中**不包含** `status: 'OFF_SALE'` 的商品

#### 3.2 检查返回数据

```json
{
  "data": [
    {
      "id": "...",
      "status": "SOLD_OUT",  // ✅ 应存在
      "stock": 0
    },
    {
      "id": "...",
      "status": "SCHEDULED",  // ✅ 应存在
      "scheduled_at": "..."
    }
    // ❌ 不应包含 status: "OFF_SALE" 的商品
  ]
}
```

### 第四步：前端验证

#### 4.1 访问超级特惠页面

访问：`/deals?from=super`

**验证点**：
- ✅ `SOLD_OUT` 商品可见，显示"商品已售空"提示
- ✅ `SOLD_OUT` 商品按钮显示"已售空"，且禁用
- ✅ `SCHEDULED` 商品可见，显示定时上架时间
- ✅ `SCHEDULED` 商品按钮显示"即将上架"，且禁用
- ✅ `OFF_SALE` 商品**不可见**（不在列表中）

#### 4.2 检查 ProductCard 渲染

**SOLD_OUT 商品应显示**：
- 商品图片
- 商品名称
- 价格信息
- 橙色提示框："商品已售空"
- 禁用按钮："已售空"

**SCHEDULED 商品应显示**：
- 商品图片
- 商品名称
- 价格信息
- 蓝色提示框：定时上架时间（如"即将在 2024-XX-XX XX:XX:XX 上架"）
- 禁用按钮："即将上架"

### 第五步：后台验证

#### 5.1 访问管理后台

访问：`/admin/super-deals`

**验证点**：
- ✅ 管理员能看到所有状态的商品（包括 `OFF_SALE`）
- ✅ 状态切换功能正常（ON_SALE ↔ SOLD_OUT ↔ SCHEDULED ↔ OFF_SALE）
- ✅ 切换状态后，前台显示同步更新

#### 5.2 测试状态切换

1. 将一个商品状态从 `ON_SALE` 改为 `SOLD_OUT`
   - ✅ 后台保存成功
   - ✅ 前台刷新后，该商品显示"已售空"

2. 将一个商品状态从 `SOLD_OUT` 改为 `OFF_SALE`
   - ✅ 后台保存成功
   - ✅ 前台刷新后，该商品消失（不可见）

3. 将一个商品状态从 `OFF_SALE` 改为 `SCHEDULED`
   - ✅ 后台保存成功
   - ✅ 前台刷新后，该商品显示定时上架信息

## 📊 验证结果记录

### 数据库验证
- [ ] RLS 策略已更新为使用 `status` 字段
- [ ] RLS 策略不再使用 `is_active` 和 `stock > 0`

### API 验证
- [ ] `/api/deals` 返回 `SOLD_OUT` 商品
- [ ] `/api/deals` 返回 `SCHEDULED` 商品
- [ ] `/api/deals` **不返回** `OFF_SALE` 商品

### 前端验证
- [ ] `SOLD_OUT` 商品可见且正确显示
- [ ] `SCHEDULED` 商品可见且正确显示
- [ ] `OFF_SALE` 商品不可见

### 后台验证
- [ ] 管理员能看到所有状态的商品
- [ ] 状态切换功能正常

## ⚠️ 注意事项

1. **执行顺序**：必须先执行 migration，再进行验证
2. **环境变量**：确保 API 使用 `SUPABASE_SERVICE_ROLE_KEY`（绕过 RLS 测试除外）
3. **缓存清理**：验证前可能需要清理浏览器缓存
4. **RLS 测试**：真正的 RLS 验证需要在 API 层面使用 `anon` key 测试
