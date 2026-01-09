# 今日特价（Daily Deals）模块技术文档

> **版本**: 1.0  
> **最后更新**: 2024  
> **维护者**: 开发团队

---

## 📋 目录

1. [数据库结构（Supabase）](#1-数据库结构supabase)
2. [后端 API 说明](#2-后端-api-说明)
3. [前端使用方式](#3-前端使用方式)
4. [错误与边界情况](#4-错误与边界情况)
5. [未来扩展建议](#5-未来扩展建议)

---

## 1️⃣ 数据库结构（Supabase）

### 表名

**`home_daily_deals`** - 首页今日特价商品管理表

### 字段说明

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | `UUID` | PRIMARY KEY | `gen_random_uuid()` | 主键，自动生成 |
| `product_id` | `UUID` | NOT NULL, FOREIGN KEY | - | 关联的商品ID，引用 `products(id)`，级联删除 |
| `sort` / `order_index` | `INTEGER` | NOT NULL | `0` | 排序索引，数字越小越靠前（已统一为 `order_index`） |
| `is_active` | `BOOLEAN` | NOT NULL | `true` | 是否启用该特价商品 |
| `start_at` | `TIMESTAMP WITH TIME ZONE` | NOT NULL | `NOW()` | 折扣开始时间 |
| `end_at` | `TIMESTAMP WITH TIME ZONE` | NULL | `NULL` | 折扣结束时间，`NULL` 表示长期有效 |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | - | `NOW()` | 记录创建时间 |

### 字段设计目的

#### `start_at` / `end_at` 字段

- **`start_at`**: 控制特价活动的开始时间
  - 必须字段，默认值为当前时间
  - 用于判断特价是否已开始
  - 支持未来时间，可用于提前配置活动

- **`end_at`**: 控制特价活动的结束时间
  - 可选字段（可为 `NULL`）
  - `NULL` 表示长期有效，不会自动过期
  - 非 `NULL` 时，系统会在该时间后自动隐藏该特价商品

#### `order_index` 字段

- 用于控制特价商品在首页的显示顺序
- 数字越小，显示越靠前
- 支持相同数值，但建议使用连续递增的数字（如 0, 1, 2, 3...）
- **历史兼容性**: 代码中同时兼容 `sort` 和 `order_index` 字段名，优先使用 `order_index`

### 索引

```sql
-- 商品ID索引（用于JOIN查询）
CREATE INDEX idx_home_daily_deals_product ON home_daily_deals(product_id);

-- 启用状态索引（用于过滤）
CREATE INDEX idx_home_daily_deals_active ON home_daily_deals(is_active);

-- 排序索引（用于排序）
CREATE INDEX idx_home_daily_deals_sort ON home_daily_deals(sort);

-- 时间字段索引（用于时间范围查询）
CREATE INDEX idx_home_daily_deals_start_at ON home_daily_deals(start_at);
CREATE INDEX idx_home_daily_deals_end_at ON home_daily_deals(end_at);
CREATE INDEX idx_home_daily_deals_time_range ON home_daily_deals(start_at, end_at);
```

### 示例记录

#### 有效期内数据

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "product_id": "123e4567-e89b-12d3-a456-426614174000",
  "order_index": 1,
  "is_active": true,
  "start_at": "2024-01-01T00:00:00+00:00",
  "end_at": "2024-12-31T23:59:59+00:00",
  "created_at": "2024-01-01T10:00:00+00:00",
  "product": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "name": "RTX 4090 显卡",
    "image_url": "https://example.com/rtx4090.jpg",
    "price_current": 12999,
    "price_original": 15999
  }
}
```

#### 过期数据

```json
{
  "id": "660e8400-e29b-41d4-a716-446655440001",
  "product_id": "223e4567-e89b-12d3-a456-426614174001",
  "order_index": 2,
  "is_active": true,
  "start_at": "2023-12-01T00:00:00+00:00",
  "end_at": "2023-12-31T23:59:59+00:00",
  "created_at": "2023-12-01T10:00:00+00:00"
}
```

**注意**: 该记录虽然 `is_active = true`，但由于 `end_at` 已过期，不会在首页显示。

#### 长期有效数据

```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "product_id": "323e4567-e89b-12d3-a456-426614174002",
  "order_index": 0,
  "is_active": true,
  "start_at": "2024-01-01T00:00:00+00:00",
  "end_at": null,
  "created_at": "2024-01-01T10:00:00+00:00"
}
```

**注意**: `end_at = null` 表示该特价长期有效，不会自动过期。

---

## 2️⃣ 后端 API 说明

### 获取今日特价接口

#### 接口地址

```
GET /api/home/daily-deals
```

#### 请求参数

无需参数（GET 请求）

#### 返回 JSON 结构

**成功响应** (200):

```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "product_id": "123e4567-e89b-12d3-a456-426614174000",
      "sort": 1,
      "order_index": 1,
      "is_active": true,
      "start_at": "2024-01-01T00:00:00+00:00",
      "end_at": "2024-12-31T23:59:59+00:00",
      "created_at": "2024-01-01T10:00:00+00:00",
      "product": {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "name": "RTX 4090 显卡",
        "image_url": "https://example.com/rtx4090.jpg",
        "price_current": 12999,
        "price_original": 15999
      }
    }
  ],
  "error": null
}
```

**错误响应** (500):

```json
{
  "data": [],
  "error": null
}
```

**注意**: 即使发生错误，API 也会返回 `{ data: [], error: null }`，避免前端崩溃。

### 过滤逻辑

API 会自动过滤，**只返回当前时间仍然有效的商品**：

1. **启用状态**: `is_active = true`
2. **开始时间**: `start_at <= NOW()`
3. **结束时间**: `end_at IS NULL OR end_at >= NOW()`

**SQL 查询逻辑**:

```sql
SELECT 
  *,
  product:products!product_id (
    id,
    name,
    image_url,
    price_current,
    price_original
  )
FROM home_daily_deals
WHERE is_active = true
  AND start_at <= NOW()
  AND (end_at IS NULL OR end_at >= NOW())
ORDER BY order_index ASC, sort ASC
```

**代码实现** (参考 `app/api/home/daily-deals/route.ts`):

```typescript
// 先查询所有启用的特价
const { data: allData } = await supabase
  .from('home_daily_deals')
  .select(`*, product:products!product_id (...)`)
  .eq('is_active', true)
  .lte('start_at', now)

// 手动过滤：end_at IS NULL OR end_at >= now
const filteredData = (allData || []).filter((deal: any) => {
  if (!deal.end_at) return true // end_at 为 NULL，长期有效
  return new Date(deal.end_at) >= new Date(now)
})

// 按 order_index 排序（兼容 sort 字段）
filteredData.sort((a: any, b: any) => {
  const aIndex = a.order_index ?? a.sort ?? 0
  const bIndex = b.order_index ?? b.sort ?? 0
  return aIndex - bIndex
})
```

---

## 3️⃣ 前端使用方式

### 如何渲染今日特价卡片

**组件位置**: `components/FeaturedProducts/index.tsx`

**使用示例**:

```typescript
'use client'

import { useEffect, useState } from 'react'
import ProductCard from '@/components/ProductCard'
import type { FeaturedDeal } from '@/types/homeContent'

export default function FeaturedProducts() {
  const [featuredDeals, setFeaturedDeals] = useState<FeaturedDeal[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        // 调用 API，禁用缓存确保获取最新数据
        const dealsRes = await fetch('/api/home/daily-deals', { 
          cache: 'no-store' 
        })
        const dealsResult = await dealsRes.json()

        if (dealsRes.ok && dealsResult.data && Array.isArray(dealsResult.data)) {
          // 转换数据格式
          const transformedDeals = dealsResult.data
            .filter((deal: any) => deal.product) // 过滤掉没有 product 的项
            .map((deal: any) => ({
              id: deal.id,
              product_id: deal.product.id,
              product: deal.product,
              is_active: deal.is_active || true,
              order_index: deal.order_index ?? deal.sort ?? 0,
            }))
          
          // 限制显示数量（最多4个）
          setFeaturedDeals(transformedDeals.slice(0, 4))
        } else {
          setFeaturedDeals([])
        }
      } catch (error) {
        console.error('加载数据失败:', error)
        setFeaturedDeals([])
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  return (
    <section className="py-12 bg-gray-50">
      <div className="container mx-auto px-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">今日特价</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              <div className="col-span-4 text-center py-8 text-gray-500">
                加载中...
              </div>
            ) : featuredDeals.length === 0 ? (
              <div className="col-span-4 text-center py-8 text-gray-500">
                暂无特价商品
              </div>
            ) : (
              featuredDeals.map((deal) => {
                const product = deal.product
                if (!product) return null
                return (
                  <ProductCard 
                    key={deal.id} 
                    id={product.id}
                    name={product.name}
                    image={product.image_url || ''}
                    originalPrice={product.price_original || 0}
                    currentPrice={product.price_current || 0}
                    badge="特价"
                    link={`/products/${product.id}`}
                  />
                )
              })
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
```

### 如何处理 "无特价数据" 的情况

前端组件已经处理了以下情况：

1. **加载中状态**: 显示 "加载中..."
2. **空数据状态**: 显示 "暂无特价商品"
3. **API 错误**: 静默处理，显示空状态
4. **商品数据缺失**: 使用 `.filter((deal: any) => deal.product)` 过滤掉无效数据

**最佳实践**:

```typescript
// ✅ 推荐：始终检查数据有效性
if (dealsRes.ok && dealsResult.data && Array.isArray(dealsResult.data)) {
  const validDeals = dealsResult.data.filter((deal: any) => deal.product)
  setFeaturedDeals(validDeals)
} else {
  setFeaturedDeals([]) // 确保状态为数组
}

// ❌ 不推荐：直接使用可能为 undefined 的数据
setFeaturedDeals(dealsResult.data) // 可能导致渲染错误
```

### 如何避免重复列表

**当前实现**: 使用 `.slice(0, 4)` 限制显示数量

**如果需要去重**:

```typescript
// 按 product_id 去重（保留第一个）
const uniqueDeals = transformedDeals.reduce((acc: any[], deal: any) => {
  const exists = acc.find((d: any) => d.product_id === deal.product_id)
  if (!exists) {
    acc.push(deal)
  }
  return acc
}, [])

setFeaturedDeals(uniqueDeals.slice(0, 4))
```

**注意事项**:
- API 层面不会返回重复的 `product_id`（数据库层面可添加唯一约束）
- 前端去重是额外的安全措施
- 如果业务允许同一商品多次出现在特价列表，则不需要去重

---

## 4️⃣ 错误与边界情况

### 当 `start_at` 和 `end_at` 为空时的默认行为

#### `start_at` 为空

- **数据库约束**: `start_at` 是 `NOT NULL` 字段，默认值为 `NOW()`
- **API 行为**: 如果某条记录的 `start_at` 为 `NULL`（理论上不应该发生），查询会失败或返回空结果
- **建议**: 确保所有记录的 `start_at` 都有值

#### `end_at` 为空

- **数据库约束**: `end_at` 允许为 `NULL`
- **API 行为**: `end_at IS NULL` 表示长期有效，会正常返回
- **业务逻辑**: 
  ```typescript
  if (!deal.end_at) return true // 长期有效
  return new Date(deal.end_at) >= new Date(now) // 检查是否过期
  ```

### 如何避免曾经导致删除字段的历史问题

**历史问题回顾**: 在迁移过程中，可能存在字段重命名（`sort` → `order_index`）导致的数据不一致问题。

**防护措施**:

1. **代码兼容性**: API 和前端同时支持 `sort` 和 `order_index`
   ```typescript
   const orderIndex = deal.order_index ?? deal.sort ?? 0
   ```

2. **迁移脚本**: 使用安全的迁移脚本（参考 `migrations/027_add_time_fields_to_home_daily_deals.sql`）
   ```sql
   -- 检查字段是否存在再重命名
   IF EXISTS (SELECT 1 FROM ... WHERE column_name = 'sort')
   AND NOT EXISTS (SELECT 1 FROM ... WHERE column_name = 'order_index')
   THEN
     ALTER TABLE home_daily_deals RENAME COLUMN sort TO order_index;
   END IF;
   ```

3. **数据验证**: 在创建/更新记录时，确保字段值有效
   ```typescript
   // 确保 order_index 有默认值
   const orderIndex = input.order_index ?? 0
   ```

**注意事项**:
- ⚠️ **永远不要直接删除字段**，先添加新字段，迁移数据，再删除旧字段
- ⚠️ **使用 `IF EXISTS` 检查**，避免重复执行迁移脚本报错
- ⚠️ **保留向后兼容性**，至少保留一个版本的兼容代码

### 对未来扩展（活动标签 / 优先级）的预留说明

#### 活动标签扩展

**建议字段**:

```sql
ALTER TABLE home_daily_deals 
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

COMMENT ON COLUMN home_daily_deals.tags IS '活动标签数组，如：["限时","热门","新品"]';
```

**使用场景**:
- 前端可根据标签显示不同的徽章（如 "限时"、"热门"）
- 支持多标签筛选
- 便于活动分类管理

#### 优先级扩展

**建议字段**:

```sql
ALTER TABLE home_daily_deals 
ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 0;

COMMENT ON COLUMN home_daily_deals.priority IS '优先级，数字越大优先级越高，用于同 order_index 时的二次排序';
```

**排序逻辑**:

```typescript
filteredData.sort((a: any, b: any) => {
  // 先按 priority 降序
  if (a.priority !== b.priority) {
    return b.priority - a.priority
  }
  // 再按 order_index 升序
  const aIndex = a.order_index ?? a.sort ?? 0
  const bIndex = b.order_index ?? b.sort ?? 0
  return aIndex - bIndex
})
```

**注意事项**:
- 新增字段时，确保设置合理的默认值
- 更新 API 返回结构，包含新字段
- 更新前端类型定义（`types/homeContent.ts`）

---

## 5️⃣ 未来扩展建议

### 支持倒计时展示

**实现方案**:

1. **前端倒计时组件**:

```typescript
'use client'

import { useEffect, useState } from 'react'

interface CountdownProps {
  endAt: string | null
}

export function Countdown({ endAt }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState<string>('')

  useEffect(() => {
    if (!endAt) {
      setTimeLeft('长期有效')
      return
    }

    const updateCountdown = () => {
      const now = new Date().getTime()
      const end = new Date(endAt).getTime()
      const diff = end - now

      if (diff <= 0) {
        setTimeLeft('已结束')
        return
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      const seconds = Math.floor((diff % (1000 * 60)) / 1000)

      setTimeLeft(`${days}天 ${hours}:${minutes}:${seconds}`)
    }

    updateCountdown()
    const interval = setInterval(updateCountdown, 1000)

    return () => clearInterval(interval)
  }, [endAt])

  return (
    <div className="text-sm text-red-600 font-semibold">
      剩余时间: {timeLeft}
    </div>
  )
}
```

2. **在 ProductCard 中使用**:

```typescript
<ProductCard 
  {...productProps}
  countdown={deal.end_at}
/>
```

**注意事项**:
- 只在 `end_at` 不为 `NULL` 时显示倒计时
- 使用 `setInterval` 定期更新，注意清理避免内存泄漏
- 考虑时区问题，确保时间计算准确

### 支持多时段活动

**需求场景**: 同一商品在不同时间段有不同的特价活动

**实现方案**:

1. **数据库设计**: 当前表结构已支持（一个 `product_id` 可以有多条记录）

2. **API 过滤逻辑**: 确保只返回当前时间有效的记录

3. **前端展示**: 显示当前有效的特价，隐藏已过期或未开始的特价

**示例数据**:

```json
[
  {
    "id": "deal-1",
    "product_id": "product-123",
    "start_at": "2024-01-01T00:00:00+00:00",
    "end_at": "2024-01-31T23:59:59+00:00",
    "order_index": 1
  },
  {
    "id": "deal-2",
    "product_id": "product-123",
    "start_at": "2024-02-01T00:00:00+00:00",
    "end_at": "2024-02-28T23:59:59+00:00",
    "order_index": 2
  }
]
```

**注意事项**:
- ⚠️ 如果同一商品在同一时间段有多条记录，API 会返回多条，前端需要去重
- ⚠️ 建议在数据库层面添加约束，防止同一商品在同一时间段重复配置

### 后台管理页面如何配置

**管理接口** (已实现):

- `GET /api/admin/daily-deals/list` - 获取所有特价（包括过期和未开始的）
- `POST /api/admin/daily-deals/create` - 创建特价
- `PUT /api/admin/daily-deals/update/[id]` - 更新特价
- `DELETE /api/admin/daily-deals/delete/[id]` - 删除特价

**配置表单字段**:

```typescript
interface DailyDealForm {
  product_id: string          // 商品选择器（下拉/搜索）
  order_index: number          // 排序索引（数字输入）
  is_active: boolean           // 启用状态（开关）
  start_at: string            // 开始时间（日期时间选择器）
  end_at: string | null        // 结束时间（日期时间选择器，可选）
}
```

**UI 建议**:

1. **商品选择**: 使用搜索下拉框，支持按名称/ID搜索
2. **时间选择**: 使用日期时间选择器，支持时区选择
3. **预览功能**: 实时预览当前时间下哪些特价会显示
4. **批量操作**: 支持批量启用/禁用、批量删除

**注意事项**:
- 验证 `start_at < end_at`（如果 `end_at` 不为空）
- 验证 `order_index` 为整数
- 验证 `product_id` 存在且有效
- 提供"长期有效"选项（`end_at = null`）

---

## 📝 总结

### 关键要点

1. **时间字段**: `start_at` 必须，`end_at` 可选（`NULL` 表示长期有效）
2. **排序字段**: 使用 `order_index`，代码兼容 `sort` 字段
3. **过滤逻辑**: API 自动过滤，只返回当前时间有效的特价
4. **错误处理**: API 错误时返回空数组，前端显示友好提示
5. **数据验证**: 前端过滤无效数据（如 `product` 为空的记录）

### 常见问题

**Q: 为什么有些特价商品不显示？**  
A: 检查以下条件：
- `is_active = true`
- `start_at <= 当前时间`
- `end_at IS NULL OR end_at >= 当前时间`

**Q: 如何让特价长期有效？**  
A: 设置 `end_at = NULL`

**Q: 如何调整显示顺序？**  
A: 修改 `order_index` 字段，数字越小越靠前

**Q: 同一商品可以配置多个特价吗？**  
A: 可以，但需要确保时间段不重叠，或前端去重处理

---

**文档维护**: 如有问题或建议，请联系开发团队。


