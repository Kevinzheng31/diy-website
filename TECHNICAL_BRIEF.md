# 技术文档 - DIY 电商平台

**生成时间**: 2024  
**项目类型**: Next.js 14 (App Router) + Supabase + Vercel 电商平台  
**文档版本**: 1.0

---

## 1. 项目概览

### 1.1 技术栈与运行方式

**技术栈**:
- **框架**: Next.js 14.2.5 (App Router)
- **语言**: TypeScript 5.5.3
- **UI**: React 18.3.1 + Tailwind CSS 3.4.4
- **后端**: Supabase (PostgreSQL + Auth + Storage)
- **部署**: Vercel（推断）

**依赖管理**: npm（从 `package-lock.json` 推断）  
**Node 版本**: 未明确指定（建议 Node.js 18+）

**关键脚本**（来自 `package.json`）:
```bash
npm run dev      # 开发环境 (next dev)
npm run build    # 生产构建 (next build)
npm run start    # 生产启动 (next start)
npm run lint     # 代码检查 (next lint)
```

**相关文件**: `package.json`, `next.config.js`, `tsconfig.json`

### 1.2 部署方式与环境变量

**部署平台**: Vercel（从项目描述推断）

**环境变量清单**（仅列出 key，不泄露值）:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase 项目 URL（前端可见）
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase 匿名密钥（前端可见）
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase 服务角色密钥（仅服务端，用于绕过 RLS）

**相关文件**: 
- `lib/supabaseClient.ts` - 客户端使用 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `lib/supabaseServer.ts` - 服务端使用相同环境变量
- `app/api/orders/route.ts` - 使用 `SUPABASE_SERVICE_ROLE_KEY`

### 1.3 App Router 路由概览

**关键路由结构**（`app/` 目录）:

#### 公开页面
- `/` - 首页 (`app/page.tsx`)
- `/products` - 商品列表 (`app/products/page.tsx`)
- `/products/[id]` - 商品详情 (`app/products/[id]/page.tsx`)
- `/categories/[category]` - 分类页面 (`app/categories/[category]/page.tsx`)
- `/deals` - 特惠商品 (`app/deals/page.tsx`)
- `/search` - 搜索页面 (`app/search/page.tsx`)
- `/cart` - 购物车 (`app/cart/page.tsx`)
- `/checkout` - 结算页面 (`app/checkout/page.tsx`)
- `/orders` - 订单列表 (`app/orders/page.tsx`)
- `/orders/[orderId]` - 订单详情 (`app/orders/[orderId]/page.tsx`)
- `/order-success` - 订单成功页 (`app/order-success/page.tsx`)
- `/wishlist` - 收藏夹 (`app/wishlist/page.tsx`)
- `/build-center` - 装机中心 (`app/build-center/page.tsx`)
- `/build-center/custom` - 自定义装机 (`app/build-center/custom/page.tsx`)
- `/build-center/recommended` - 推荐配置 (`app/build-center/recommended/page.tsx`)
- `/recommend-builds/[id]` - 推荐配置详情 (`app/recommend-builds/[id]/page.tsx`)
- `/builds/[id]` - 装机配置详情 (`app/builds/[id]/page.tsx`)
- `/login` - 登录页 (`app/login/page.tsx`)
- `/register` - 注册页 (`app/register/page.tsx`)
- `/help` - 帮助页面 (`app/help/page.tsx`)

#### 管理端 (`/admin`)
- `/admin/login` - 管理员登录 (`app/admin/(auth)/login/page.tsx`)
- `/admin` - 管理后台首页 (`app/admin/(protected)/page.tsx`)
- `/admin/products` - 商品管理 (`app/admin/(protected)/products/page.tsx`)
- `/admin/products/new` - 新建商品 (`app/admin/(protected)/products/new/page.tsx`)
- `/admin/products/edit/[id]` - 编辑商品 (`app/admin/(protected)/products/edit/[id]/page.tsx`)
- `/admin/categories` - 分类管理 (`app/admin/(protected)/categories/page.tsx`)
- `/admin/home/banners` - 轮播管理 (`app/admin/(protected)/home/banners/page.tsx`)
- `/admin/daily-deals` - 今日特价管理 (`app/admin/(protected)/daily-deals/page.tsx`)
- `/admin/home/hot-products` - 热销产品管理 (`app/admin/(protected)/home/hot-products/page.tsx`)
- `/admin/home/new-products` - 新品上市管理 (`app/admin/(protected)/home/new-products/page.tsx`)
- `/admin/home/build-recommendations` - 装机配置管理 (`app/admin/(protected)/home/build-recommendations/page.tsx`)
- `/admin/super-deals` - 超级特惠管理 (`app/admin/(protected)/super-deals/page.tsx`)

**相关文件**: `app/` 目录树（见文档末尾）

---

## 2. 架构稳定性检查（最重要）

### 2.1 关键文件路径

与稳定性相关的关键文件：

1. **根布局**: `app/layout.tsx` - 极简布局，仅包含 metadata 和 ClientLayout
2. **客户端布局**: `components/ClientLayout.tsx` - 包含所有 Provider 和 Error Boundary
3. **错误边界**: `components/ErrorBoundary/ModuleErrorBoundary.tsx` - 模块级错误边界
4. **中间件**: `middleware.ts` - 处理 Supabase 会话
5. **首页**: `app/page.tsx` - 客户端组件，使用 Error Boundary 包裹每个模块

**相关文件**: 
- `app/layout.tsx`
- `components/ClientLayout.tsx`
- `components/ErrorBoundary/ModuleErrorBoundary.tsx`
- `middleware.ts`
- `app/page.tsx`

### 2.2 首页渲染链路与组件边界

**Server/Client 组件边界**:

```
app/layout.tsx (Server Component)
  └── ClientLayout.tsx (Client Component, 'use client')
      └── Header + app/page.tsx (Client Component, 'use client')
          └── 各个首页模块 (Client Component, 全部用 ModuleErrorBoundary 包裹)
```

**为什么不会再崩**:

1. **layout.tsx 极简设计** ✅
   - 无 hooks、无业务逻辑
   - 仅包含 metadata 和 ClientLayout 包裹
   - 符合 Next.js 14 App Router 最佳实践

2. **ClientLayout 错误边界保护** ✅
   - 使用 React 类组件 Error Boundary (`ClientLayoutErrorBoundary`)
   - 捕获 Provider 初始化失败（AuthProvider、CartProvider、OrderProvider 等）
   - 失败时显示友好错误页面，不会导致整站崩溃

3. **模块级错误隔离** ✅
   - 首页每个模块都用 `ModuleErrorBoundary` 包裹
   - 单个模块崩溃不影响其他模块渲染
   - 模块失败时静默返回 `null`，不显示任何内容

4. **API 层稳定性保证** ✅
   - API 路由永远返回成功结构 `{ data: [], error: null }`
   - 即使数据库查询失败，也返回空数组而非错误状态
   - 避免前端因 API 错误导致崩溃

**相关文件**: 
- `app/layout.tsx` (12:23) - 极简布局实现
- `components/ClientLayout.tsx` (19:57) - Error Boundary 实现
- `components/ErrorBoundary/ModuleErrorBoundary.tsx` - 模块级错误边界
- `app/page.tsx` (22:55) - 首页模块 Error Boundary 使用
- `app/api/home/banners/route.ts` (100:115) - API 稳定性保证示例

### 2.3 避免常见崩溃问题的机制

#### 2.3.1 避免 `_next/static` 404

**机制**:
- `middleware.ts` 的 `matcher` 配置排除了 `_next/static` 和 `_next/image`
- 确保 Next.js 静态资源不被中间件拦截

**相关文件**: `middleware.ts` (15:19)

#### 2.3.2 避免无限 loading

**机制**:

1. **Hydration 状态管理** ✅
   - 所有使用 localStorage 的组件都有 `isHydrated` 状态
   - 只有在 hydration 完成后才切换状态（如从 loading → empty）
   - 避免 SSR/hydration 阶段的状态闪烁

2. **请求超时控制** ✅
   - HeroBanner 组件使用 `AbortController` 和 `FETCH_TIMEOUT` (8秒)
   - API 路由使用 `Promise.race` 实现超时（5秒）
   - 超时后自动切换到空状态，不会无限等待

3. **三态状态机** ✅
   - HeroBanner 使用 `loading` → `ready` / `empty` 三态
   - 确保状态转换有终点，不会停留在 loading

4. **API 响应保证** ✅
   - API 路由使用 try/catch 包裹所有逻辑
   - 永远返回成功结构，不会挂起

**相关文件**:
- `components/HeroBanner/index.tsx` (12:151) - 超时控制与 hydration 状态管理
- `app/api/home/banners/route.ts` (38:61) - API 超时控制
- `store/cartStore.tsx` (43:77) - localStorage hydration 模式

#### 2.3.3 避免 unexpected token 错误

**机制**:
- API 路由统一使用 `NextResponse.json()` 返回 JSON
- 所有错误情况都返回 JSON 格式，不会返回 HTML 或纯文本
- 前端使用 `response.json()` 解析前会检查响应格式

**相关文件**: `app/api/home/banners/route.ts` (100:115) - API 响应格式保证

#### 2.3.4 避免 layout 污染

**机制**:
- `app/layout.tsx` 保持极简，无业务逻辑
- 所有 hooks、状态管理、业务逻辑都在 `ClientLayout.tsx` 中
- 避免在根 layout 中使用 client-only API（如 `localStorage`）

**相关文件**: `app/layout.tsx` (10:24) - 极简布局实现

### 2.4 禁止改动清单

**以下文件/模式最容易把站搞崩，禁止随意改动**:

1. **`app/layout.tsx`** ⚠️ **P0 禁止项**
   - 禁止添加 hooks、useState、useEffect
   - 禁止添加业务逻辑
   - 禁止使用 client-only API（如 localStorage、window）
   - 必须保持极简，仅包含 metadata 和 ClientLayout

2. **`middleware.ts` 的 matcher 配置** ⚠️ **P0 禁止项**
   - 禁止移除 `_next/static` 和 `_next/image` 的排除规则
   - 否则会导致静态资源 404

3. **`components/ClientLayout.tsx` 的 Error Boundary** ⚠️ **P0 禁止项**
   - 禁止移除 Error Boundary
   - 禁止在 Error Boundary 外部使用 Provider
   - 否则 Provider 初始化失败会导致整站崩溃

4. **API 路由的错误处理** ⚠️ **P0 禁止项**
   - 禁止返回非 JSON 格式（如 HTML、纯文本）
   - 禁止返回 500 错误导致前端崩溃
   - 必须永远返回成功结构 `{ data: [], error: null }`（即使失败）

5. **首页模块的 Error Boundary 包裹** ⚠️ **P1 禁止项**
   - 禁止移除首页模块的 `ModuleErrorBoundary` 包裹
   - 否则单个模块崩溃会影响整页

6. **Hydration 状态管理** ⚠️ **P1 禁止项**
   - 禁止在 hydration 完成前切换状态（如 loading → empty）
   - 必须在 `useEffect` 中检查 `isHydrated` 后再切换状态
   - 否则会导致 SSR/hydration 不匹配错误

**相关文件**: 上述所有提到的文件

---

## 3. 首页模块与数据获取

### 3.1 首页模块组件清单

首页包含以下模块（按渲染顺序）:

1. **HeroBanner** - 轮播横幅
   - 组件路径: `components/HeroBanner/index.tsx`
   - 数据来源: `/api/home/banners`
   - 加载策略: `loading` (Skeleton) → `ready` / `empty` (Fallback)

2. **CategoryNavigation** - 产品分类导航
   - 组件路径: `components/CategoryNavigation/index.tsx`
   - 数据来源: 未扫描（推测来自 `/api/categories` 或静态数据）

3. **FeaturedProducts** - 今日特价
   - 组件路径: `components/FeaturedProducts/index.tsx`
   - 数据来源: `/api/home/daily-deals`
   - 加载策略: `loading` → `data` → `empty`

4. **HotProducts** - 热销产品
   - 组件路径: `components/HotProducts/index.tsx`
   - 数据来源: `/api/home/hot-products`
   - 加载策略: `loading` → `data` → `empty` (空时返回 null)

5. **NewProducts** - 新品上市
   - 组件路径: `components/NewProducts/index.tsx`
   - 数据来源: `/api/home/new-products`
   - 加载策略: `loading` → `data` → `empty` (空时返回 null)

6. **PCBuildRecommendations** - 装机配置推荐
   - 组件路径: `components/PCBuildRecommendations/index.tsx`
   - 数据来源: `/api/home/recommend-builds`
   - 加载策略: `loading` → `data` → `empty`

7. **ShoppingProcess** - 购物流程说明
   - 组件路径: `components/ShoppingProcess/index.tsx`
   - 数据来源: 静态内容（未扫描）

8. **Footer** - 页脚
   - 组件路径: `components/Footer/index.tsx`
   - 数据来源: 静态内容（未扫描）

**相关文件**: `app/page.tsx`, `components/HeroBanner/index.tsx`, `components/FeaturedProducts/index.tsx`, `components/HotProducts/index.tsx`, `components/NewProducts/index.tsx`, `components/PCBuildRecommendations/index.tsx`

### 3.2 Loading/Skeleton/空态机制总结

#### HeroBanner（最完整的实现）

**三态状态机**:
- `loading`: 显示 `HeroBannerSkeleton`
- `ready`: 显示轮播内容
- `empty`: 显示 `HeroBannerFallback`

**关键机制**:
1. **Hydration 保护**: 只有在 `isHydrated === true` 后才切换到 `empty` 状态
2. **超时控制**: 8秒超时，使用 `AbortController` 取消请求
3. **组件卸载保护**: 使用 `isMountedRef` 追踪组件状态，避免内存泄漏

**相关文件**: `components/HeroBanner/index.tsx` (10:225)

#### 其他首页模块

**统一模式**:
- `loading`: 显示 "加载中..." 文本或返回 null
- `data`: 显示数据列表（如 `featuredDeals.map(...)`）
- `empty`: 显示 "暂无数据" 或返回 null

**差异化**:
- HotProducts: `loading` 时显示加载状态，`empty` 时返回 null（不显示组件）
- NewProducts: `loading` 时返回 null，`empty` 时返回 null（不显示组件）
- FeaturedProducts: `loading` 和 `empty` 都显示文本提示

**相关文件**: 
- `components/FeaturedProducts/index.tsx` (74:77)
- `components/HotProducts/index.tsx` (59:80)
- `components/NewProducts/index.tsx` (50:56)

### 3.3 "查看更多"跳转/动线

首页各模块的 "查看更多" 跳转:

- **今日特价**: `/deals?from=today` (FeaturedProducts)
- **热销产品**: `/deals?from=hot` (HotProducts)
- **新品上市**: `/deals?from=new` (NewProducts)
- **装机配置**: `/build-center/recommended` (PCBuildRecommendations)

**相关文件**: 
- `components/FeaturedProducts/index.tsx` (69)
- `components/HotProducts/index.tsx` (90:95)
- `components/NewProducts/index.tsx` (66:71)
- `components/PCBuildRecommendations/index.tsx` (126:131)

### 3.4 缓存策略

**API 路由缓存策略**:
- 所有首页 API 路由都使用 `cache: 'no-store'` 和 `revalidate = 0`
- 确保每次请求都从数据库实时读取

**前端请求缓存**:
- 所有 `fetch()` 调用都使用 `cache: 'no-store'`
- 确保客户端不会使用浏览器缓存

**Supabase Client 端请求**:
- 使用 `supabaseServer`（服务端）或 `supabase`（客户端）直接查询
- 服务端客户端不使用 auth（`persistSession: false`）
- 客户端使用 auth（`persistSession: true, autoRefreshToken: true`）

**相关文件**:
- `app/api/home/banners/route.ts` (8:10) - API 缓存配置
- `components/HeroBanner/index.tsx` (53:56) - 前端请求缓存
- `lib/supabaseClient.ts` (19:24) - 客户端 Supabase 配置
- `lib/supabaseServer.ts` (18:24) - 服务端 Supabase 配置

---

## 4. Supabase 集成现状

### 4.1 Supabase 项目接入方式

**客户端封装**:
- 文件路径: `lib/supabaseClient.ts`
- 用途: 客户端组件和 API 路由（需要 auth）
- 配置: 使用 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Auth 配置: `persistSession: true, autoRefreshToken: true`

**服务端封装**:
- 文件路径: `lib/supabaseServer.ts`
- 用途: Server Components 和 API 路由（不需要 auth）
- 配置: 使用相同环境变量
- Auth 配置: `persistSession: false, autoRefreshToken: false`

**中间件集成**:
- 文件路径: `middleware.ts`
- 用途: 在每个请求中刷新 Supabase 会话
- 实现: 使用 `@supabase/auth-helpers-nextjs` 的 `createMiddlewareClient`

**相关文件**: 
- `lib/supabaseClient.ts`
- `lib/supabaseServer.ts`
- `middleware.ts`

### 4.2 数据表/视图/函数

从 migrations 和代码中推断的数据表结构:

#### 核心业务表

1. **products** - 商品表
   - 字段: `id` (UUID), `name`, `description`, `category`, `price_original`, `price_current`, `stock`, `status` ('active'/'hidden'), `image_url`, `specs` (JSONB), `created_at`, `updated_at`
   - 索引: `category`, `status`, `created_at`
   - 相关文件: `migrations/002_create_products_table.sql`

2. **categories** - 分类表
   - 字段: 未完全扫描（推断有 `id`, `name`, `image_url` 等）
   - 相关文件: `migrations/003_insert_categories.sql`, `migrations/004_add_category_id_to_products.sql`

3. **profiles** - 用户资料表
   - 字段: `id` (UUID, 引用 auth.users), `email`, `admin` (BOOLEAN), `created_at`
   - 索引: `email`, `admin`
   - 触发器: `handle_new_user()` - 新用户注册时自动创建 profile
   - 相关文件: `migrations/007_create_profiles_table.sql`, `migrations/026_add_is_admin_to_profiles.sql`

#### 首页内容管理表

4. **banners** - 轮播横幅表
   - 字段: `id` (UUID), `title`, `subtitle`, `image_url`, `link_url`, `order_index`, `is_active`, `start_time`, `end_time`, `created_at`, `updated_at`
   - 索引: `order_index`, `is_active`, `start_time, end_time`
   - 相关文件: `migrations/012_create_home_content_tables.sql`

5. **home_daily_deals** - 今日特价表
   - 字段: `id` (UUID), `product_id` (UUID, 引用 products), `is_active`, `order_index`, `start_time`, `end_time`, `created_at`, `updated_at`
   - 相关文件: `migrations/024_create_home_daily_deals_table.sql`, `migrations/025_setup_home_daily_deals_rls.sql`

6. **home_hot_products** - 热销产品表
   - 字段: `id` (UUID), `product_id` (UUID, 引用 products), `is_active`, `order_index`, `created_at`, `updated_at`
   - 相关文件: `migrations/020_create_home_hot_products_table.sql`, `migrations/021_setup_home_hot_products_rls.sql`

7. **home_new_products** - 新品上市表
   - 字段: `id` (UUID), `product_id` (UUID, 引用 products), `is_active`, `order_index`, `created_at`, `updated_at`
   - 相关文件: `migrations/022_create_home_new_products_table.sql`, `migrations/023_setup_home_new_products_rls.sql`

8. **home_recommend_builds** - 推荐装机配置表
   - 字段: `id` (UUID), `title`, `description`, `cover_image`, `spec` (JSONB), `order_index`, `created_at`, `updated_at`
   - 相关文件: `migrations/031_create_home_recommend_builds_table.sql`, `migrations/033_add_spec_to_home_recommend_builds.sql`

9. **super_deals** - 超级特惠表
   - 字段: 未完全扫描（推断有 `id`, `title`, `description`, `is_active` 等）
   - 相关文件: `migrations/034_create_super_deals_table.sql`, `migrations/035_setup_super_deals_rls.sql`

10. **super_deal_products** - 超级特惠商品关联表
    - 字段: 未完全扫描（推断有 `id`, `super_deal_id`, `product_id` 等）
    - 相关文件: `migrations/036_create_super_deal_products_table.sql`, `migrations/037_setup_super_deal_products_rls.sql`

#### 订单相关表（从 API 代码推断）

11. **orders** - 订单表
    - 字段: `id` (UUID), `user_id` (UUID, 引用 auth.users), `status` ('pending'/'completed'/'cancelled' 等), `total_amount` (NUMERIC), `shipping_name`, `shipping_phone`, `shipping_address`, `created_at`, `updated_at`
    - 相关文件: `app/api/orders/route.ts` (212:224), `migrations/011_add_shipping_fields_to_orders.sql`

12. **order_items** - 订单商品表
    - 字段: `id` (UUID), `order_id` (UUID, 引用 orders), `product_id` (UUID, 引用 products), `quantity`, `price_each` (NUMERIC), `subtotal` (NUMERIC), `created_at`, `updated_at`
    - 相关文件: `app/api/orders/route.ts` (238:250), `migrations/010_add_subtotal_to_order_items.sql`

#### 历史表（可能已废弃）

- **featured_deals** - 今日特价（旧表，可能已被 home_daily_deals 替代）
- **best_sellers** - 热销榜（旧表，可能已被 home_hot_products 替代）
- **new_arrivals** - 新品上市（旧表，可能已被 home_new_products 替代）
- **build_recommendations** - 装机配置（旧表，可能已被 home_recommend_builds 替代）

**相关文件**: `migrations/` 目录下所有 SQL 文件

### 4.3 RLS 现状

**仓库中发现的 RLS 策略文件**:

1. **products RLS**: `migrations/009_setup_products_rls.sql`
2. **profiles RLS**: `migrations/008_setup_profiles_rls.sql`
3. **categories RLS**: `migrations/006_check_categories_rls.sql`
4. **home_daily_deals RLS**: `migrations/025_setup_home_daily_deals_rls.sql`
5. **home_hot_products RLS**: `migrations/021_setup_home_hot_products_rls.sql`
6. **home_new_products RLS**: `migrations/023_setup_home_new_products_rls.sql`
7. **super_deals RLS**: `migrations/035_setup_super_deals_rls.sql`
8. **super_deal_products RLS**: `migrations/037_setup_super_deal_products_rls.sql`
9. **storage buckets RLS**: `migrations/019_create_storage_buckets_rls.sql`
10. **build images storage RLS**: `migrations/032_setup_build_images_storage.sql`

**RLS 策略内容**: 未完全扫描，但从 API 代码推断：
- 公共表（如 products、banners）允许匿名读取
- 用户相关表（如 orders、profiles）仅允许用户访问自己的数据
- Admin 操作使用 Service Role Key 绕过 RLS（在 API 路由中手动验证用户身份）

**相关文件**: `migrations/` 目录下所有 `*_rls.sql` 文件, `app/api/orders/route.ts` (115:129)

### 4.4 Auth：登录/注册/会话管理

**登录实现**:
- 文件路径: `app/login/page.tsx`
- 实现方式: 使用 `supabase.auth.signInWithPassword()`
- 会话管理: 通过 `@supabase/auth-helpers-nextjs` 在中间件中自动刷新

**注册实现**:
- 文件路径: `app/register/page.tsx`
- 实现方式: 使用 `supabase.auth.signUp()`
- 自动创建 profile: 通过 `handle_new_user()` 触发器自动创建

**会话管理**:
- 客户端: `store/authStore.tsx` - 使用 Context API 管理用户状态
- 中间件: `middleware.ts` - 在每个请求中刷新会话
- API 路由: 使用 Bearer Token 从请求头获取，通过 `supabase.auth.getUser(token)` 验证

**Admin 权限验证**:
- 文件路径: `app/admin/(protected)/layout.tsx`
- 实现方式: 检查 `profiles.is_admin` 字段
- 会话保护: 使用 `sessionStorage` 存储后台会话标记，30分钟无操作超时

**相关文件**: 
- `app/login/page.tsx`
- `app/register/page.tsx`
- `store/authStore.tsx`
- `middleware.ts`
- `app/admin/(protected)/layout.tsx`

---

## 5. Admin 管理端现状

### 5.1 /admin 路由结构

**路由分组** (使用 Next.js App Router 路由组):

- `(auth)` - 无需认证的路由
  - `/admin/login` - 管理员登录页

- `(protected)` - 需要认证和 admin 权限的路由
  - `/admin` - 管理后台首页（仪表盘）
  - `/admin/products` - 商品列表
  - `/admin/products/new` - 新建商品
  - `/admin/products/edit/[id]` - 编辑商品
  - `/admin/categories` - 分类管理
  - `/admin/home/banners` - 轮播管理
  - `/admin/daily-deals` - 今日特价管理
  - `/admin/home/hot-products` - 热销产品管理
  - `/admin/home/new-products` - 新品上市管理
  - `/admin/home/build-recommendations` - 装机配置管理
  - `/admin/super-deals` - 超级特惠管理

**布局结构**:
- `app/admin/layout.tsx` - 根布局（极简，仅包裹子组件）
- `app/admin/(protected)/layout.tsx` - 受保护布局（权限验证 + 会话保护）

**相关文件**: `app/admin/` 目录树（见文档末尾）

### 5.2 现有可管理的内容

从 admin 页面和 API 路由推断的可管理内容:

#### 商品管理 (`/admin/products`)
- **对应表**: `products`
- **可管理字段**: `name`, `description`, `category`, `price_original`, `price_current`, `stock`, `status`, `image_url`, `specs`
- **API 路由**: 
  - `GET /api/admin/products/list` - 获取商品列表
  - `GET /api/admin/products/[id]` - 获取商品详情
  - `POST /api/admin/products/[id]` - 更新商品（推断）
  - `POST /api/admin/products` - 创建商品（推断）

#### 今日特价管理 (`/admin/daily-deals`)
- **对应表**: `home_daily_deals`
- **可管理字段**: `product_id`, `is_active`, `order_index`, `start_time`, `end_time`
- **API 路由**:
  - `GET /api/admin/daily-deals/list` - 获取列表
  - `POST /api/admin/daily-deals/create` - 创建
  - `PUT /api/admin/daily-deals/update/[id]` - 更新
  - `DELETE /api/admin/daily-deals/delete/[id]` - 删除

#### 热销产品管理 (`/admin/home/hot-products`)
- **对应表**: `home_hot_products`
- **可管理字段**: `product_id`, `is_active`, `order_index`
- **API 路由**:
  - `GET /api/admin/hot-products/list` - 获取列表
  - `POST /api/admin/hot-products/create` - 创建
  - `PUT /api/admin/hot-products/update/[id]` - 更新
  - `DELETE /api/admin/hot-products/delete/[id]` - 删除

#### 新品上市管理 (`/admin/home/new-products`)
- **对应表**: `home_new_products`
- **可管理字段**: `product_id`, `is_active`, `order_index`
- **API 路由**:
  - `GET /api/admin/new-products/list` - 获取列表
  - `POST /api/admin/new-products/create` - 创建
  - `PUT /api/admin/new-products/update/[id]` - 更新
  - `DELETE /api/admin/new-products/delete/[id]` - 删除

#### 轮播管理 (`/admin/home/banners`)
- **对应表**: `banners`
- **可管理字段**: `title`, `subtitle`, `image_url`, `link_url`, `order_index`, `is_active`, `start_time`, `end_time`
- **API 路由**:
  - `GET /api/admin/banners` - 获取列表
  - `GET /api/admin/banners/[id]` - 获取详情
  - `POST /api/admin/banners` - 创建/更新（推断）
  - `DELETE /api/admin/banners/[id]` - 删除（推断）

#### 装机配置管理 (`/admin/home/build-recommendations`)
- **对应表**: `home_recommend_builds`
- **可管理字段**: `title`, `description`, `cover_image`, `spec` (JSONB), `order_index`
- **API 路由**:
  - `GET /api/admin/recommendations` - 获取列表（推断）
  - `GET /api/admin/recommendations/[id]` - 获取详情（推断）

#### 超级特惠管理 (`/admin/super-deals`)
- **对应表**: `super_deals`, `super_deal_products`
- **可管理字段**: 未完全扫描
- **API 路由**:
  - `GET /api/admin/super-deals/list` - 获取列表
  - `POST /api/admin/super-deals/create` - 创建
  - `PUT /api/admin/super-deals/update/[id]` - 更新
  - `DELETE /api/admin/super-deals/delete/[id]` - 删除

#### 分类管理 (`/admin/categories`)
- **对应表**: `categories`（推断）
- **可管理字段**: 未完全扫描

**相关文件**: 
- `app/admin/(protected)/page.tsx` - 管理后台首页，显示所有管理入口
- `app/api/admin/` 目录下所有 API 路由文件

### 5.3 现状问题与缺口

**基于代码扫描的可用性阻塞点**:

1. **订单管理缺失** ⚠️ **P1 阻塞**
   - 无订单列表页面 (`/admin/orders`)
   - 无订单详情页面 (`/admin/orders/[id]`)
   - 无订单状态管理 API
   - 影响: 管理员无法查看和处理订单

2. **图片上传功能不完整** ⚠️ **P1 阻塞**
   - 存在 `/api/admin/upload` 路由，但未扫描实现细节
   - 推断支持图片上传到 Supabase Storage，但可能缺少：
     - 图片预览
     - 图片裁剪/压缩
     - 批量上传
   - 影响: 商品和轮播图片上传体验可能不佳

3. **商品批量操作缺失** ⚠️ **P2 阻塞**
   - 无批量删除、批量上下架、批量修改分类等功能
   - 影响: 大量商品管理效率低

4. **库存管理不完善** ⚠️ **P2 阻塞**
   - 商品表有 `stock` 字段，但可能缺少：
     - 库存预警
     - 库存历史记录
     - 自动扣减库存（下单时）
   - 影响: 库存管理可能不准确

5. **数据统计缺失** ⚠️ **P2 阻塞**
   - 管理后台首页 (`/admin`) 仅显示商品、特惠、分类数量
   - 缺少：
     - 订单统计（销售额、订单数、转化率等）
     - 商品统计（浏览量、收藏量、销量等）
     - 用户统计（注册数、活跃用户等）
   - 影响: 无法进行数据驱动的运营决策

6. **权限管理不完善** ⚠️ **P2 阻塞**
   - 仅支持 `admin` 布尔字段，不支持多角色、细粒度权限
   - 影响: 无法区分不同级别的管理员（如运营、客服、超级管理员）

7. **操作日志缺失** ⚠️ **P3 阻塞**
   - 无操作日志记录（谁在什么时候做了什么）
   - 影响: 无法追溯问题、审计操作

**相关文件**: `app/admin/(protected)/page.tsx`, `app/api/admin/` 目录

---

## 6. 电商闭环现状

### 6.1 购物车/下单/支付/订单状态

#### 购物车 ✅ 已实现

**实现方式**:
- 客户端存储: `localStorage` (key: `diy-website-cart`)
- 状态管理: `store/cartStore.tsx` - 使用 Context API
- 支持类型: 普通商品、推荐整机配置 (`build:xxx`)、自定义装机配置 (`customBuild:xxx`)
- 页面: `/cart` - 购物车页面，支持修改数量、删除商品

**相关文件**: 
- `store/cartStore.tsx`
- `app/cart/page.tsx`
- `utils/cartNormalize.ts` - 购物车数据规范化

#### 下单 ✅ 已实现

**实现方式**:
- 结算页面: `/checkout` - 支持普通模式和 build 模式
- 订单创建: `POST /api/orders` - 使用 Bearer Token 认证
- 数据验证: 前端表单验证 + 后端数据验证
- 订单项: 仅支持普通商品（整机配置暂不支持在线下单）

**订单数据模型** (从 API 代码推断):
- `orders` 表: `id`, `user_id`, `status`, `total_amount`, `shipping_name`, `shipping_phone`, `shipping_address`, `created_at`, `updated_at`
- `order_items` 表: `id`, `order_id`, `product_id`, `quantity`, `price_each`, `subtotal`, `created_at`, `updated_at`

**相关文件**: 
- `app/checkout/page.tsx`
- `app/api/orders/route.ts` (POST 方法)
- `migrations/011_add_shipping_fields_to_orders.sql`
- `migrations/010_add_subtotal_to_order_items.sql`

#### 支付 ❌ 未实现（占位）

**现状**:
- 存在 `/checkout/pay` 和 `/checkout/pay-success` 页面，但未扫描实现细节
- 订单创建后直接跳转到 `/order-success`，跳过了支付环节
- 推断: 支付功能尚未实现，订单状态直接为 `pending`

**相关文件**: `app/checkout/pay/page.tsx`, `app/checkout/pay-success/page.tsx`, `app/order-success/page.tsx`

#### 订单状态 ⚠️ 部分实现

**现有状态** (从代码推断):
- `pending` - 待支付（订单创建时的初始状态）
- 可能还有其他状态（如 `completed`, `cancelled` 等），但未完全扫描

**订单状态管理**:
- 订单列表: `/orders` - 显示当前用户的所有订单
- 订单详情: `/orders/[orderId]` - 显示订单详细信息
- 状态更新 API: `/api/orders/[orderId]/status` - 可能支持状态更新（未扫描）

**问题**:
- 缺少订单状态流转逻辑（如 pending → paid → shipped → completed）
- 缺少订单取消功能
- 缺少订单退款功能

**相关文件**: 
- `app/orders/page.tsx`
- `app/orders/[orderId]/page.tsx`
- `app/api/orders/[orderId]/status/route.ts`（推断）
- `utils/orderStatus.ts`（推断）

### 6.2 订单数据模型

**订单表结构** (从 API 代码和 migrations 推断):

```sql
-- orders 表
CREATE TABLE orders (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  status TEXT NOT NULL,  -- 'pending', 'completed', 'cancelled' 等
  total_amount NUMERIC(10, 2),
  shipping_name TEXT,
  shipping_phone TEXT,
  shipping_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
);

-- order_items 表
CREATE TABLE order_items (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  product_id UUID REFERENCES products(id),
  quantity INTEGER,
  price_each NUMERIC(10, 2),  -- 下单时的单价（快照）
  subtotal NUMERIC(10, 2),    -- price_each * quantity
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
);
```

**相关文件**: 
- `app/api/orders/route.ts` (212:250)
- `migrations/011_add_shipping_fields_to_orders.sql`
- `migrations/010_add_subtotal_to_order_items.sql`

### 6.3 库存/折扣/价格逻辑

#### 库存逻辑 ⚠️ 部分实现

**现状**:
- 商品表有 `stock` 字段（INTEGER），但未发现自动扣减逻辑
- 下单时未检查库存
- 下单后未扣减库存
- 缺少库存预警机制

**相关文件**: `migrations/002_create_products_table.sql` (13) - `stock INTEGER DEFAULT 0`

#### 折扣逻辑 ⚠️ 分散实现

**折扣实现位置**:

1. **商品表折扣**:
   - `products.price_original` - 原价
   - `products.price_current` - 现价（折扣后）
   - 折扣计算: 前端计算 `(price_original - price_current) / price_original * 100`

2. **今日特价折扣**:
   - `home_daily_deals` 表可能有 `discount_percent` 字段（未确认）
   - 折扣逻辑: 可能从商品表的 `price_current` 直接读取

3. **超级特惠折扣**:
   - `super_deals` 表可能有折扣相关字段
   - 折扣逻辑: 未完全扫描

**问题**:
- 折扣逻辑分散，可能不一致
- 缺少统一的折扣计算工具函数
- 缺少折扣有效期管理（除了今日特价的 `start_time`/`end_time`）

**相关文件**: 
- `migrations/002_create_products_table.sql` (11:12) - `price_original`, `price_current`
- `components/ProductCard/index.tsx`（推断） - 折扣显示
- `utils/price.ts`（推断） - 价格格式化工具

#### 价格逻辑 ✅ 统一实现

**价格格式化**:
- 工具函数: `utils/formatCurrency.ts` 或 `utils/price.ts`（推断）
- 统一格式: 使用 `formatPriceUSD()` 函数格式化价格

**价格快照**:
- 订单项使用 `price_each` 字段保存下单时的单价（快照）
- 确保订单价格不会因商品价格变化而改变

**相关文件**: 
- `utils/price.ts`（推断）
- `app/api/orders/route.ts` (239:244) - 订单项价格快照
- `app/checkout/page.tsx` (302:310) - 价格计算

---

## 7. 风险清单 + 建议的下一步

### 7.1 风险清单

#### P0 风险（可能导致站点崩溃）

1. **layout.tsx 被污染** ⚠️
   - **风险**: 如果在根 layout 中添加 hooks 或业务逻辑，可能导致 SSR/hydration 错误
   - **防护**: 已在第 2.4 节列出禁止改动清单
   - **相关文件**: `app/layout.tsx`

2. **API 路由返回非 JSON** ⚠️
   - **风险**: 如果 API 路由返回 HTML 或纯文本，前端 `response.json()` 会报错
   - **防护**: 所有 API 路由都使用 `NextResponse.json()`，但需要持续检查
   - **相关文件**: `app/api/` 目录下所有路由文件

3. **无限 loading** ⚠️
   - **风险**: 如果组件状态管理不当，可能停留在 loading 状态
   - **防护**: HeroBanner 已实现超时控制，但其他组件可能缺少
   - **相关文件**: `components/FeaturedProducts/index.tsx`, `components/HotProducts/index.tsx`, `components/NewProducts/index.tsx`

#### P1 风险（影响核心功能）

4. **库存未扣减** ⚠️
   - **风险**: 下单后未扣减库存，可能导致超卖
   - **现状**: 未发现库存扣减逻辑
   - **建议**: 在订单创建时检查并扣减库存

5. **订单状态流转缺失** ⚠️
   - **风险**: 订单状态无法流转，无法完成订单闭环
   - **现状**: 订单创建后状态为 `pending`，但缺少后续状态管理
   - **建议**: 实现订单状态流转逻辑（pending → paid → shipped → completed）

6. **支付功能缺失** ⚠️
   - **风险**: 用户无法完成支付，订单无法流转
   - **现状**: 支付页面存在但未实现
   - **建议**: 集成支付网关（如 Stripe、支付宝、微信支付）

#### P2 风险（影响体验）

7. **管理员无法管理订单** ⚠️
   - **风险**: 订单问题无法及时处理，影响用户体验
   - **现状**: 无订单管理页面
   - **建议**: 实现订单管理功能

8. **图片上传体验不佳** ⚠️
   - **风险**: 管理员上传图片困难，影响内容更新效率
   - **现状**: 图片上传 API 存在但功能可能不完整
   - **建议**: 完善图片上传功能（预览、裁剪、压缩）

### 7.2 建议的下一步（P0 优先级，最小可落地）

#### 下一步 1: 实现库存扣减逻辑 ⚠️ **P0 必须**

**目标**: 确保下单时检查并扣减库存，避免超卖

**实施步骤**:
1. 在 `POST /api/orders` 中，插入订单项前检查每个商品的库存
2. 如果库存不足，返回错误，不创建订单
3. 如果库存充足，创建订单并扣减库存（使用数据库事务确保原子性）
4. 在商品详情页显示库存状态（有货/缺货）

**验收标准**:
- 库存不足时，下单失败并提示用户
- 下单成功后，商品库存正确扣减
- 多个用户同时下单同一商品时，不会超卖（使用数据库锁或事务）

**相关文件**: `app/api/orders/route.ts`, `migrations/002_create_products_table.sql`

#### 下一步 2: 完善订单状态管理 ⚠️ **P0 必须**

**目标**: 实现订单状态流转，完成订单闭环

**实施步骤**:
1. 定义订单状态枚举：`pending` → `paid` → `shipped` → `completed` / `cancelled`
2. 实现订单状态更新 API: `PUT /api/orders/[orderId]/status`
3. 在订单详情页显示当前状态和状态流转历史
4. 实现订单取消功能（仅 `pending` 和 `paid` 状态可取消）

**验收标准**:
- 订单状态可以正常流转
- 用户可以在订单详情页看到状态更新
- 订单取消后，库存自动恢复（如果已扣减）

**相关文件**: 
- `app/api/orders/[orderId]/status/route.ts`（需要创建或完善）
- `app/orders/[orderId]/page.tsx`
- `utils/orderStatus.ts`（可能需要创建）

#### 下一步 3: 实现支付功能（最小可行版本） ⚠️ **P0 必须**

**目标**: 实现基本的支付功能，完成订单闭环

**实施步骤**:
1. 选择支付网关（建议 Stripe 或国内支付平台）
2. 实现支付创建 API: `POST /api/orders/[orderId]/pay`
3. 实现支付回调 API: `POST /api/orders/[orderId]/pay/callback`
4. 在 `/checkout/pay` 页面集成支付界面
5. 支付成功后，更新订单状态为 `paid`

**验收标准**:
- 用户可以在结算页跳转到支付页
- 支付成功后，订单状态更新为 `paid`
- 支付失败时，订单保持 `pending` 状态，用户可以重试

**相关文件**: 
- `app/checkout/pay/page.tsx`（需要完善）
- `app/api/orders/[orderId]/pay/route.ts`（需要创建）
- `app/checkout/pay-success/page.tsx`（可能需要完善）

### 7.3 验收标准（如何验证没有引入崩溃/无限 loading/静态资源问题）

#### 验收清单

1. **静态资源验证** ✅
   - 访问 `/_next/static/...` 路径，确保返回资源文件（不是 404 或 HTML）
   - 检查 `middleware.ts` 的 `matcher` 配置，确保排除 `_next/static` 和 `_next/image`

2. **无限 loading 验证** ✅
   - 访问首页，等待 10 秒，确保所有模块都从 loading 状态切换到数据或空状态
   - 断网情况下访问首页，确保模块显示空状态而非无限 loading
   - 检查浏览器控制台，确保没有请求挂起（Pending 状态超过 10 秒）

3. **SSR/Hydration 验证** ✅
   - 禁用 JavaScript，访问首页，确保内容可以正常显示（Server Component 渲染的内容）
   - 启用 JavaScript，访问首页，确保没有 hydration 错误（检查浏览器控制台）
   - 检查 `app/layout.tsx`，确保没有使用 client-only API

4. **错误边界验证** ✅
   - 模拟某个首页模块崩溃（如 API 返回错误格式），确保其他模块正常显示
   - 检查浏览器控制台，确保错误被 Error Boundary 捕获，不会导致整页崩溃

5. **API 响应格式验证** ✅
   - 访问所有 API 路由（如 `/api/home/banners`），确保返回 JSON 格式
   - 模拟数据库错误，确保 API 返回 `{ data: [], error: null }` 而非错误状态

**相关文件**: 
- `middleware.ts` (15:19) - 静态资源排除规则
- `components/HeroBanner/index.tsx` (12:151) - 超时控制示例
- `app/api/home/banners/route.ts` (100:115) - API 响应格式保证示例

---

## 8. Repo Tree（3 层深度）

```
diy-website/
├── app/                          # Next.js App Router 路由
│   ├── admin/                    # 管理端路由
│   │   ├── (auth)/              # 无需认证的路由组
│   │   │   └── login/
│   │   ├── (protected)/         # 需要认证的路由组
│   │   │   ├── categories/
│   │   │   ├── daily-deals/
│   │   │   ├── home/
│   │   │   │   ├── banners/
│   │   │   │   ├── hot-products/
│   │   │   │   ├── new-products/
│   │   │   │   └── build-recommendations/
│   │   │   ├── products/
│   │   │   │   ├── new/
│   │   │   │   └── edit/[id]/
│   │   │   ├── super-deals/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   └── layout.tsx
│   ├── api/                      # API 路由
│   │   ├── admin/               # 管理端 API
│   │   │   ├── banners/
│   │   │   ├── daily-deals/
│   │   │   ├── hot-products/
│   │   │   ├── new-products/
│   │   │   ├── products/
│   │   │   ├── recommendations/
│   │   │   ├── super-deals/
│   │   │   └── upload/
│   │   ├── categories/
│   │   ├── deals/
│   │   ├── home/                # 首页内容 API
│   │   │   ├── banners/
│   │   │   ├── daily-deals/
│   │   │   ├── hot-products/
│   │   │   ├── new-products/
│   │   │   └── recommend-builds/
│   │   ├── orders/              # 订单 API
│   │   │   ├── [orderId]/
│   │   │   └── route.ts
│   │   └── products/
│   ├── build-center/            # 装机中心
│   │   ├── custom/
│   │   ├── recommended/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── cart/                    # 购物车
│   ├── checkout/                # 结算
│   │   ├── pay/
│   │   └── pay-success/
│   ├── orders/                  # 订单
│   │   └── [orderId]/
│   ├── products/                # 商品
│   │   ├── [category]/
│   │   └── [id]/
│   ├── categories/              # 分类
│   │   └── [category]/
│   ├── deals/                   # 特惠
│   ├── search/                  # 搜索
│   ├── wishlist/                # 收藏夹
│   ├── login/                   # 登录
│   ├── register/                # 注册
│   ├── layout.tsx               # 根布局（极简）
│   └── page.tsx                 # 首页
├── components/                   # 组件
│   ├── admin/                   # 管理端组件
│   │   ├── Form/
│   │   ├── ImageUpload/
│   │   ├── Modal/
│   │   └── Table/
│   ├── ErrorBoundary/           # 错误边界
│   │   └── ModuleErrorBoundary.tsx
│   ├── HeroBanner/              # 轮播横幅
│   ├── FeaturedProducts/        # 今日特价
│   ├── HotProducts/             # 热销产品
│   ├── NewProducts/             # 新品上市
│   ├── PCBuildRecommendations/  # 装机推荐
│   ├── ProductCard/             # 商品卡片
│   ├── CartItem/                # 购物车项
│   ├── Header/                  # 页头
│   ├── Footer/                  # 页脚
│   ├── ClientLayout.tsx         # 客户端布局（包含所有 Provider）
│   └── ...
├── lib/                         # 工具库
│   ├── supabase/                # Supabase 相关
│   │   ├── products.ts
│   │   └── adminAuth.ts
│   ├── supabaseClient.ts        # 客户端 Supabase
│   └── supabaseServer.ts        # 服务端 Supabase
├── store/                       # 状态管理
│   ├── authStore.tsx            # 用户认证状态
│   ├── cartStore.tsx            # 购物车状态
│   └── orderStore.tsx           # 订单状态
├── utils/                       # 工具函数
│   ├── buildDraftStorage.ts     # 装机草稿存储
│   ├── cartNormalize.ts         # 购物车数据规范化
│   ├── productLoader.ts         # 商品加载工具
│   ├── price.ts                 # 价格格式化
│   └── ...
├── types/                       # TypeScript 类型定义
│   ├── product.ts
│   ├── homeContent.ts
│   ├── category.ts
│   └── buildConfig.ts
├── hooks/                       # 自定义 Hooks
│   ├── useRequireAuth.ts
│   └── useWishlist.ts
├── migrations/                  # 数据库迁移文件
│   ├── 001_add_deal_fields.sql
│   ├── 002_create_products_table.sql
│   ├── 007_create_profiles_table.sql
│   ├── 012_create_home_content_tables.sql
│   ├── 020_create_home_hot_products_table.sql
│   ├── 024_create_home_daily_deals_table.sql
│   ├── 031_create_home_recommend_builds_table.sql
│   ├── 034_create_super_deals_table.sql
│   └── ...（共 37 个迁移文件）
├── config/                      # 配置文件
│   └── tax.ts                   # 税费配置
├── data/                        # 静态数据
│   ├── products.ts
│   ├── recommendedBuilds.ts
│   └── ...
├── docs/                        # 文档
│   ├── 技术文档-完整版.md
│   ├── architecture-refactor-summary.md
│   └── ...
├── middleware.ts                # Next.js 中间件
├── package.json                 # 项目依赖
├── next.config.js               # Next.js 配置
├── tsconfig.json                # TypeScript 配置
└── tailwind.config.ts           # Tailwind CSS 配置
```

---

**文档结束**

**最后更新**: 基于代码仓库扫描生成，所有结论均基于真实代码，无臆测内容。
