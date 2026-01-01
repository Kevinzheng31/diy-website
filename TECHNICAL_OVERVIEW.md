# 电脑 DIY 电商网站 - 技术概览文档

**审查日期**：2025年  
**审查角色**：资深全栈工程师 + 架构师

---

## 1. 项目技术栈概览

### 核心技术
- **框架**：Next.js 14.2.5（App Router）
- **React**：18.3.1
- **TypeScript**：5.5.3
- **数据库**：Supabase (PostgreSQL)
- **样式**：Tailwind CSS 3.4.4

### 依赖包
- `@supabase/supabase-js`: 2.39.0
- 状态管理：React Context API（未使用 Redux/Zustand）
- 无客户端数据获取库（未使用 SWR / React Query）

### 部署与构建
- 部署平台：Vercel（推断）
- 构建工具：Next.js 内置
- 缓存策略：部分页面使用 `export const dynamic = 'force-dynamic'`

---

## 2. 目录结构简要图

```
diy-website/
├── app/                          # Next.js App Router 页面
│   ├── api/products/            # 产品 API 路由
│   ├── products/                # 产品列表 & 详情
│   ├── categories/[category]/   # 分类页面
│   ├── cart/                    # 购物车页面
│   ├── wishlist/                # 收藏页面
│   ├── checkout/                # 结算页面
│   ├── orders/                  # 订单页面
│   ├── search/                  # 搜索页面
│   ├── build-center/            # 装机中心
│   └── page.tsx                 # 首页
├── components/                   # React 组件
│   ├── ProductCard/            # 产品卡片
│   ├── ProductDetail/          # 产品详情
│   ├── FeaturedProducts/       # 首页推荐产品（⚠️使用mock）
│   ├── CategoryNavigation/     # 分类导航
│   └── ...
├── data/                        # Mock 静态数据（⚠️仍在多处使用）
│   ├── products.ts             # Mock 产品数据
│   ├── categoryMapping.ts      # 分类映射
│   ├── parts.ts                # 配件数据
│   └── recommendedBuilds.ts    # 推荐配置
├── lib/                         # 数据访问层
│   ├── supabaseClient.ts       # 客户端 Supabase 客户端
│   └── supabaseServer.ts       # 服务端 Supabase 客户端
├── store/                       # 状态管理（Context API）
│   ├── authStore.tsx           # 用户认证（localStorage）
│   ├── cartStore.tsx           # 购物车（localStorage）
│   └── orderStore.tsx          # 订单（localStorage）
├── hooks/                       # 自定义 Hooks
│   ├── useWishlist.ts          # 收藏功能（localStorage）
│   └── useRequireAuth.ts       # 认证保护
├── utils/                       # 工具函数
│   ├── productLoader.ts        # 客户端产品加载（数据库+mock fallback）
│   ├── productLoaderServer.ts  # 服务端产品加载（数据库+mock fallback）
│   ├── filterProducts.ts       # 产品筛选
│   └── ...
└── types/                       # TypeScript 类型定义
    ├── product.ts              # 产品类型（NormalizedProduct）
    └── buildConfig.ts          # 装机配置类型
```

---

## 3. 当前数据库表 & 字段（推断）

### ✅ 已存在的表

#### `products` 表
**从代码推断的字段**：

| 字段名 | 类型（推断） | 说明 | 是否必需 |
|--------|-------------|------|---------|
| `id` | `BIGSERIAL` 或 `TEXT` (UUID) | 主键，可能是自增数字或UUID字符串 | ✅ |
| `name` | `TEXT` | 产品名称 | ✅ |
| `brand` | `TEXT` | 品牌（可空） | ❌ |
| `category` | `TEXT` | 分类（可空） | ❌ |
| `image` | `TEXT` | 主图URL（可空） | ❌ |
| `original_price` | `DECIMAL(10,2)` | 原价（可空） | ❌ |
| `current_price` | `DECIMAL(10,2)` | 现价（可空） | ❌ |
| `rating` | `DECIMAL(3,2)` | 评分（可空，默认0） | ❌ |
| `reviews` | `INTEGER` | 评价数（可空，默认0） | ❌ |
| `stock` | `INTEGER` | 库存（可空，默认0） | ❌ |
| `badge` | `TEXT` | 标签：'特价'/'热销'/'新品'（可空） | ❌ |
| `description` | `TEXT` | 描述（可空） | ❌ |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 创建时间 | ✅ |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 更新时间（可空） | ❌ |

**注意**：
- 数据库中没有 `images[]`（多图数组），代码中从单图生成
- 数据库中没有 `features[]`、`specs` JSONB、`relatedProducts[]`，代码中使用默认值
- 从 `SUPABASE_SETUP.md` 可见表结构可能与代码不完全匹配

### ❌ 缺失的表

以下功能**仅使用 localStorage**，**没有数据库表**：

1. **`users` / `profiles`** - 用户表
   - 当前实现：`store/authStore.tsx` 使用 localStorage
   - 用户数据存储在 `diy-website-users` 和 `diy_user` key

2. **`carts` / `cart_items`** - 购物车表
   - 当前实现：`store/cartStore.tsx` 使用 localStorage
   - 购物车数据存储在 `diy-website-cart` key

3. **`wishlist` / `favorites`** - 收藏表
   - 当前实现：`hooks/useWishlist.ts` 使用 localStorage
   - 收藏数据存储在 `diy-website-wishlist` key

4. **`orders` / `order_items`** - 订单表
   - 当前实现：`store/orderStore.tsx` 使用 localStorage
   - 订单数据存储在 `diy_orders` key

5. **`categories`** - 分类表
   - 当前实现：`data/categoryMapping.ts` 硬编码
   - 分类数据是静态 TypeScript 对象

---

## 4. 商品数据的来源与流向

### ✅ 已完全迁移到 Supabase 的页面

| 页面/组件 | 数据源 | 加载方式 | 文件位置 |
|----------|--------|---------|---------|
| `/products` | Supabase | 客户端 `fetch('/api/products')` | `app/products/page.tsx` |
| `/products/[id]` | Supabase → mock fallback | 服务端 `loadProductServer()` | `app/products/[id]/page.tsx` |
| `/cart` | Supabase (通过 `loadProducts()`) | 客户端异步加载 | `app/cart/page.tsx` |
| `/wishlist` | Supabase (通过 `loadProducts()`) | 客户端异步加载 | `app/wishlist/page.tsx` |

### ❌ 仍使用 Mock 数据的页面

| 页面/组件 | 数据源 | 文件位置 | 影响范围 |
|----------|--------|---------|---------|
| **首页 `FeaturedProducts`** | `data/products.ts` | `components/FeaturedProducts/index.tsx` | ⚠️ **高** - 首页展示的都是假数据 |
| `/categories/[category]` | `data/products.ts` | `app/categories/[category]/page.tsx` | ⚠️ **高** - 分类页面全是假数据 |
| `/search` | `data/products.ts` | `app/search/page.tsx` | ⚠️ **中** - 搜索结果全是假数据 |
| **首页 `PCBuildRecommendations`** | `data/recommendedBuilds.ts` | `components/PCBuildRecommendations/index.tsx` | ⚠️ **低** - 装机配置（非商品数据） |

### 数据加载逻辑

#### 客户端加载（`utils/productLoader.ts`）
```typescript
loadProduct(id) → 
  1. 先查 Supabase
  2. 如果 UUID 字符串 → 不 fallback
  3. 如果数字 ID → fallback 到 mock
```

#### 服务端加载（`utils/productLoaderServer.ts`）
```typescript
loadProductServer(id) → 
  1. 先查 Supabase
  2. 如果 UUID 字符串 → 不 fallback
  3. 如果数字 ID → fallback 到 mock
```

**问题**：
- UUID 字符串产品在数据库中找不到时，不会 fallback 到 mock（正确行为）
- 但数字 ID 产品可能错误地从 mock 加载，导致数据不一致

---

## 5. 收藏/购物车/详情页目前的实现方式与潜在问题

### 收藏功能（Wishlist）

**实现方式**：
- **存储**：`localStorage` (`diy-website-wishlist`)
- **格式**：`string[]`（统一为字符串 ID）
- **Hook**：`hooks/useWishlist.ts`
- **页面**：`app/wishlist/page.tsx`（使用 `loadProducts()` 加载产品详情）

**潜在问题**：
1. ✅ **已修复**：ID 格式统一（已统一为 string，使用 Set 去重）
2. ✅ **已修复**：UUID 不会 fallback 到 mock
3. ⚠️ **未解决**：数据仅存在 localStorage，用户切换设备/浏览器会丢失
4. ⚠️ **未解决**：未登录用户和已登录用户无法区分，无法同步到服务器
5. ⚠️ **未解决**：没有数据库持久化，无法跨设备同步

### 购物车功能（Cart）

**实现方式**：
- **存储**：`localStorage` (`diy-website-cart`)
- **格式**：`CartItem[]`，每个项包含 `{ id: string | number, quantity: number }`
- **Store**：`store/cartStore.tsx`（Context API）
- **页面**：`app/cart/page.tsx`（使用 `loadProducts()` 加载产品详情）

**潜在问题**：
1. ⚠️ **未解决**：数据仅存在 localStorage，用户切换设备/浏览器会丢失
2. ⚠️ **未解决**：未登录用户和已登录用户无法区分
3. ⚠️ **未解决**：没有数据库持久化，无法跨设备同步
4. ⚠️ **潜在问题**：并发操作可能导致数据丢失（多个标签页同时修改）
5. ✅ **已修复**：支持字符串和数字 ID（通过 `cartNormalize.ts`）

### 商品详情页

**实现方式**：
- **路由**：`/products/[id]`（Server Component）
- **加载**：`loadProductServer(id)`（优先 Supabase，fallback mock）
- **组件**：`components/ProductDetail/index.tsx`

**潜在问题**：
1. ✅ **已修复**：UUID 字符串不会 fallback 到 mock
2. ⚠️ **未解决**：数字 ID 仍可能 fallback 到 mock，导致数据不一致
3. ⚠️ **未解决**：没有缓存策略（无 ISR/SSG），每次请求都查数据库
4. ⚠️ **未解决**：如果数据库产品被删除，可能错误显示 mock 数据

---

## 6. 缓存策略分析

### 当前缓存实现

| 页面类型 | 缓存策略 | 实现方式 | 问题 |
|---------|---------|---------|------|
| 首页 `/` | **无缓存**（Client Component） | `'use client'` + 静态数据 | ⚠️ 每次访问都重新渲染 |
| 产品列表 `/products` | **无缓存**（Client Component） | `useEffect` + `fetch('/api/products')` | ⚠️ 每次访问都重新请求 |
| 产品详情 `/products/[id]` | **无缓存**（Server Component） | 服务端直接查询 | ⚠️ 每次请求都查数据库 |
| 分类页面 `/categories/[category]` | **无缓存**（Client Component） | 直接读取 mock 数据 | ⚠️ 静态数据但无优化 |
| 结算页面 `/checkout` | **强制动态** | `export const dynamic = 'force-dynamic'` | ✅ 明确不缓存 |

### 缺失的缓存机制

1. **没有使用 ISR (Incremental Static Regeneration)**
   - 产品列表和详情页应该使用 ISR，定期重新生成

2. **没有使用 SWR / React Query**
   - 客户端数据获取没有缓存和重新验证机制
   - 数据更新后前端可能显示旧数据

3. **API 路由没有缓存头**
   - `/api/products` 没有设置 `Cache-Control` 头

4. **没有使用 Next.js 的 `revalidate`**
   - 页面没有配置重新验证时间

### 数据更新后前端不刷新的原因

1. **客户端组件**：`/products` 页面使用 `useEffect`，只在组件挂载时请求一次
2. **没有轮询**：没有定期重新获取数据的机制
3. **没有事件监听**：没有监听数据变化的机制（如 WebSocket）
4. **浏览器缓存**：`fetch` 可能使用浏览器缓存

---

## 7. 最优先需要改进的 3 个点

### 🚨 优先级 1：统一商品数据源

**问题**：
- 首页 `FeaturedProducts`、分类页面、搜索页面仍使用 mock 数据
- 用户看到的数据不一致（首页是假数据，产品列表是真数据）

**解决方案**：
1. 将 `components/FeaturedProducts/index.tsx` 改为从 Supabase 加载
2. 将 `app/categories/[category]/page.tsx` 改为从 Supabase 加载（按分类筛选）
3. 将 `app/search/page.tsx` 改为从 Supabase 加载（按关键词搜索）
4. 创建统一的 API 路由支持筛选和搜索：`/api/products?category=CPU&badge=特价`

**预期效果**：
- 全站商品数据统一来源
- 数据库更新后所有页面都能看到最新数据

---

### 🚨 优先级 2：实现数据库持久化的购物车和收藏

**问题**：
- 购物车和收藏仅存在 localStorage，用户切换设备会丢失
- 未登录用户和已登录用户无法区分
- 无法实现“加入购物车后在其他设备也能看到”

**解决方案**：
1. 在 Supabase 创建 `carts` 和 `wishlist` 表
2. 修改 `store/cartStore.tsx` 和 `hooks/useWishlist.ts`，支持：
   - 已登录用户：同步到数据库
   - 未登录用户：继续使用 localStorage，登录后合并数据
3. 实现数据同步逻辑：
   - 登录时：合并 localStorage 和数据库数据
   - 登出时：清空 localStorage
   - 数据变更时：同时更新 localStorage 和数据库

**预期效果**：
- 用户可以在不同设备间同步购物车和收藏
- 登录用户数据持久化，不会因清除浏览器数据而丢失

---

### 🚨 优先级 3：实现合理的缓存策略

**问题**：
- 产品列表和详情页每次访问都查数据库，性能差
- 数据更新后前端可能显示旧数据
- 没有利用 Next.js 的 ISR 功能

**解决方案**：
1. 产品列表页 `/products`：
   - 改为 Server Component
   - 使用 ISR：`export const revalidate = 60`（60秒重新验证）
2. 产品详情页 `/products/[id]`：
   - 使用 ISR：`export const revalidate = 300`（5分钟重新验证）
   - 或使用 `generateStaticParams` 预生成热门产品
3. API 路由 `/api/products`：
   - 添加缓存头：`Cache-Control: public, s-maxage=60, stale-while-revalidate=300`
4. 客户端组件使用 SWR：
   - 安装 `swr`：`npm install swr`
   - 在需要实时数据的页面使用 SWR 获取数据

**预期效果**：
- 页面加载速度提升（静态生成 + 缓存）
- 数据库压力降低（减少查询次数）
- 数据更新后自动重新验证（ISR）

---

## 8. 其他需要注意的问题

### 用户认证系统
- **当前**：使用 localStorage，密码使用 `btoa` 简单编码（不安全）
- **建议**：迁移到 Supabase Auth，使用标准的认证流程

### 订单系统
- **当前**：订单数据仅存在 localStorage
- **建议**：创建 `orders` 和 `order_items` 表，实现数据库持久化

### 分类系统
- **当前**：分类数据硬编码在 `data/categoryMapping.ts`
- **建议**：创建 `categories` 表，支持动态管理分类

### 错误处理
- **当前**：部分页面有错误处理，但不完善
- **建议**：统一错误处理机制，添加错误边界（Error Boundary）

### 类型安全
- **当前**：使用 TypeScript，但部分地方使用 `any`
- **建议**：消除所有 `any` 类型，提高类型安全

---

## 附录：文件引用关系图

### Mock 数据被引用的位置

| Mock 数据文件 | 被引用位置 | 状态 |
|--------------|-----------|------|
| `data/products.ts` | `components/FeaturedProducts/index.tsx` | ⚠️ **需迁移** |
| `data/products.ts` | `app/categories/[category]/page.tsx` | ⚠️ **需迁移** |
| `data/products.ts` | `app/search/page.tsx` | ⚠️ **需迁移** |
| `data/products.ts` | `utils/productLoader.ts` (fallback) | ✅ **保留**（用于兼容） |
| `data/products.ts` | `utils/productLoaderServer.ts` (fallback) | ✅ **保留**（用于兼容） |
| `data/recommendedBuilds.ts` | `components/PCBuildRecommendations/index.tsx` | ⚠️ **可选迁移** |
| `data/categoryMapping.ts` | `app/categories/[category]/page.tsx` | ⚠️ **需迁移到数据库** |

### Supabase 查询位置

| 查询位置 | 表名 | 用途 |
|---------|------|------|
| `app/api/products/route.ts` | `products` | 获取所有产品 |
| `utils/productLoader.ts` | `products` | 客户端加载单个/多个产品 |
| `utils/productLoaderServer.ts` | `products` | 服务端加载单个产品 |

---

**文档结束**

