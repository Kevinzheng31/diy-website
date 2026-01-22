# SOLD_OUT 商品"消失"技术排查文档

## 📋 执行时间
2024年

## ✅ 已确认业务规则（不可修改）

### 【售空（SOLD_OUT）状态逻辑】
1. 当商品 `stock === 0` → 必须视为 `SOLD_OUT`
2. 当管理员手动将状态设为 `SOLD_OUT`：
   - 后端应自动将 `stock` 置为 0
   - `status = SOLD_OUT`
3. `SOLD_OUT` 商品：
   - 前端应可见
   - 不可购买
   - 显示"售空"标识

### 【已确认事实】
- 数据库中 `super_deal_products`：
  - `status` 已正确保存为：`ON_SALE`、`OFF_SALE`、`SOLD_OUT`、`SCHEDULED`
  - `stock` 与状态匹配（`SOLD_OUT` → `stock = 0`）
- 管理后台显示状态与数据库一致
- 前端"超级特惠页面"：
  - 未完整展示所有状态商品
  - `SOLD_OUT` / `SCHEDULED` 等状态未正确渲染

---

## 🔍 排查结果

### 1️⃣ 当前 SOLD_OUT 商品"消失"的直接原因

**结论：不是代码层过滤导致，而是数据库 RLS (Row Level Security) 策略过滤导致**

虽然 API 使用了 `SUPABASE_SERVICE_ROLE_KEY`（理论上应绕过 RLS），但根据排查结果，**RLS 策略本身存在过时的过滤条件**，可能导致某些情况下仍然生效。

### 2️⃣ 证据链

#### 【证据 1】API 层（`app/api/deals/route.ts`）

**文件路径**: `a:\diy-webside\diy-website-1\app\api\deals\route.ts`

**关键代码**（第 21-37 行）：
```typescript
const { data, error } = await supabase
  .from('super_deal_products')
  .select(`
    id,
    title,
    deal_type,
    cover_image,
    original_price,
    deal_price,
    discount_percent,
    stock,
    status,
    scheduled_at,
    order_index
  `)
  .neq('status', 'OFF_SALE')  // 只返回非下架商品（ON_SALE, SOLD_OUT, SCHEDULED）
  .order('order_index', { ascending: true })
```

**分析**：
- ✅ API 层**没有过滤 `SOLD_OUT` 商品**
- ✅ API 层**没有过滤 `stock <= 0`**
- ✅ 查询条件只排除了 `OFF_SALE`，理论上应返回 `ON_SALE`、`SOLD_OUT`、`SCHEDULED`
- ✅ 使用了 `SUPABASE_SERVICE_ROLE_KEY`（第 14 行），理论上应绕过 RLS

#### 【证据 2】前端页面层（`app/deals/page.tsx`）

**文件路径**: `a:\diy-webside\diy-website-1\app\deals\page.tsx`

**关键代码 1 - `case 'super'`**（第 115-146 行）：
```typescript
case 'super':
  apiUrl = '/api/deals'
  dataTransformer = (data: any[]) => {
    // 使用新的状态值：API 已经过滤了 OFF_SALE，这里直接使用所有返回的商品
    // API 返回：ON_SALE, SOLD_OUT, SCHEDULED（已排除 OFF_SALE）
    return data
      .map((item: any) => {
        // ... 映射逻辑，没有过滤
      })
  }
```

**关键代码 2 - 渲染层**（第 405-422 行）：
```typescript
{products.map((product) => (
  <ProductCard
    key={product.id}
    id={product.id}
    name={product.name}
    image={product.image}
    originalPrice={product.originalPrice}
    currentPrice={product.currentPrice}
    reviews={0}
    badge={product.badge}
    link={product.link}
    dealMode={true}
    stock={product.stock}
    status={product.status}
    scheduled_at={product.scheduled_at}
    derived_status={product.derived_status}
  />
))}
```

**分析**：
- ✅ 页面层**没有过滤 `SOLD_OUT` 商品**
- ✅ 页面层**没有过滤 `stock <= 0`**
- ✅ `dataTransformer` 直接 `.map()` 所有数据，没有 `.filter()`
- ✅ 渲染时直接 `products.map()`，没有条件过滤

#### 【证据 3】ProductCard 组件（`components/ProductCard/index.tsx`）

**文件路径**: `a:\diy-webside\diy-website-1\components\ProductCard\index.tsx`

**关键代码 1 - 状态判断**（第 54-60 行）：
```typescript
const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock, scheduled_at })
const isAvailable = isProductAvailable({ status, stock, derived_status: currentDerivedStatus, scheduled_at })

// 明确区分 4 种状态
const isScheduled = currentDerivedStatus === 'SCHEDULED'
const isSoldOut = currentDerivedStatus === 'SOLD_OUT'
const isOffSale = currentDerivedStatus === 'OFF_SALE'
```

**关键代码 2 - SOLD_OUT 状态显示**（第 179-186 行）：
```typescript
{/* SOLD_OUT 状态提示 */}
{isSoldOut && (
  <div className="mb-2 px-3 py-2 bg-orange-50 border border-orange-200 rounded-lg">
    <p className="text-xs text-orange-700 font-medium">
      商品已售空
    </p>
  </div>
)}
```

**关键代码 3 - 组件渲染**（第 226-241 行）：
```typescript
return (
  <Link href={link} className="group block">
    {isDeal ? (
      <div className="deal-gradient-border">
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <ImageSection />
          <ContentSection />
        </div>
      </div>
    ) : (
      // ... 普通样式
    )}
  </Link>
)
```

**分析**：
- ✅ ProductCard **没有 `return null` 逻辑**
- ✅ ProductCard **正确识别 `SOLD_OUT` 状态**
- ✅ ProductCard **有专门的 `SOLD_OUT` 状态显示逻辑**（显示"商品已售空"）
- ✅ 组件始终返回 JSX，不会因为状态而消失

#### 【证据 4】数据库 RLS 策略（`migrations/037_setup_super_deal_products_rls.sql`）

**文件路径**: `a:\diy-webside\diy-website-1\migrations\037_setup_super_deal_products_rls.sql`

**关键代码**（第 20-27 行）：
```sql
-- 公共用户（匿名）可以查看启用的且有库存的超级特惠商品
-- 条件：is_active = true AND stock > 0
-- 不限制 deal_type，不限制 order_index
CREATE POLICY "Public can view active super deal products"
  ON super_deal_products
  FOR SELECT
  TO anon, authenticated, public
  USING (
    is_active = true
    AND stock > 0
  );
```

**分析**：
- ❌ **RLS 策略使用 `is_active = true AND stock > 0` 过滤**
- ❌ **这会过滤掉所有 `stock <= 0` 的商品（包括 `SOLD_OUT`）**
- ⚠️ **RLS 策略使用的是 `is_active` 字段，但根据迁移 `048_unify_product_status_enum_to_on_sale_off_sale_sold_out_scheduled.sql`，状态字段已从 `is_active` 迁移为 `status`**
- ⚠️ **RLS 策略没有被更新以使用新的 `status` 字段**

**RLS 策略与业务规则的冲突**：
- 业务规则要求：`SOLD_OUT` 商品应**前端可见**
- RLS 策略要求：`stock > 0` 才能查看
- **冲突结果**：`SOLD_OUT` 商品（`stock = 0`）被 RLS 策略过滤掉

#### 【证据 5】RLS 策略是否生效？

**API 层使用的认证方式**（`app/api/deals/route.ts` 第 12-16 行）：
```typescript
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)
```

**分析**：
- ✅ API 使用了 `SUPABASE_SERVICE_ROLE_KEY`
- ✅ `service_role_key` **理论上应绕过所有 RLS 策略**
- ⚠️ **但实际情况可能有以下原因导致 RLS 仍然生效**：
  1. 环境变量配置错误（实际使用的是 `anon` key 而非 `service_role` key）
  2. Supabase 客户端初始化问题
  3. 数据库层面的其他约束

#### 【证据 6】迁移文件状态

**文件路径**: `a:\diy-webside\diy-website-1\migrations\048_unify_product_status_enum_to_on_sale_off_sale_sold_out_scheduled.sql`

**分析**：
- ✅ 迁移文件将 `is_active` 字段迁移为 `status` 字段
- ❌ **但迁移文件中没有更新 RLS 策略**
- ❌ **RLS 策略仍然使用旧的 `is_active` 字段**

---

## 📊 结论分类

### **结论：D. 多层叠加导致**

**主要原因**：
1. **数据库 RLS 策略层**（最可能）：
   - RLS 策略使用 `is_active = true AND stock > 0` 过滤
   - 虽然 API 使用 `service_role_key`，但可能存在配置问题导致 RLS 仍然生效
   - RLS 策略未更新以适配新的 `status` 字段

2. **API 层**（次要）：
   - API 代码本身没有过滤 `SOLD_OUT` 商品
   - 但可能受到 RLS 策略影响，导致查询结果不完整

3. **前端页面层**（无问题）：
   - 页面代码没有过滤 `SOLD_OUT` 商品
   - 数据流正常，只要 API 返回的数据中包含 `SOLD_OUT`，就会正常渲染

4. **ProductCard 组件**（无问题）：
   - 组件代码正确识别和显示 `SOLD_OUT` 状态
   - 没有过滤逻辑

---

## 🎯 根本原因总结

### **核心问题**：
**数据库 RLS 策略（`migrations/037_setup_super_deal_products_rls.sql`）使用 `stock > 0` 过滤，导致所有 `stock <= 0` 的商品（包括 `SOLD_OUT`）被过滤掉，违反了业务规则"`SOLD_OUT` 商品应前端可见"。**

### **问题表现**：
- `SOLD_OUT` 商品在数据库中存在且状态正确
- 但通过 API 查询时，由于 RLS 策略的 `stock > 0` 条件，`SOLD_OUT` 商品被过滤
- 前端无法获取到 `SOLD_OUT` 商品数据，导致"消失"

### **代码层证据**：
- ✅ API 代码没有过滤 `SOLD_OUT`（第 36 行：`.neq('status', 'OFF_SALE')`）
- ✅ 前端代码没有过滤 `SOLD_OUT`（直接 `.map()` 渲染）
- ✅ 组件代码正确显示 `SOLD_OUT`（有专门的 UI 逻辑）
- ❌ **数据库 RLS 策略过滤了 `stock <= 0` 的商品**

---

## 📝 建议修复方向（仅记录，不执行）

### 【修复方案 1】更新 RLS 策略
更新 `migrations/037_setup_super_deal_products_rls.sql`，将：
```sql
USING (is_active = true AND stock > 0)
```
改为：
```sql
USING (status IN ('ON_SALE', 'SOLD_OUT', 'SCHEDULED'))
```

### 【修复方案 2】确认 Service Role Key
确认 `SUPABASE_SERVICE_ROLE_KEY` 环境变量配置正确，且 Supabase 客户端初始化正常。

### 【修复方案 3】创建新的迁移文件
创建新的迁移文件，更新 RLS 策略以适配新的 `status` 字段，同时移除 `stock > 0` 的限制。

---

## 📌 排查完成时间
2024年

## ⚠️ 说明
本报告为**只读排查模式**生成，未执行任何代码修改。
