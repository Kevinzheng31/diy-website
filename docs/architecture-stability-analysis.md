# Next.js App Router 架构稳定性分析报告

## 一、问题根因总结

### 1.1 当前架构风险点

#### ✅ 已修复（低风险）
- **app/layout.tsx**: 已正确分离为 Server Component，通过 `ClientLayout` 包裹 client components
- **Root Layout 结构**: 符合 Next.js 14 App Router 规范

#### ❌ 高风险问题

1. **build-center/layout.tsx**
   - 问题：使用了 `'use client'` 和 `usePathname()`
   - 影响：可能导致该路由下的 chunk 构建不稳定
   - 位置：`app/build-center/layout.tsx:1-11`

2. **deals/page.tsx 状态管理**
   - 问题：使用 `useState` 管理 `activeSection`，而不是完全由 URL 驱动
   - 影响：可能导致"查看更多"跳转后数据不一致
   - 位置：`app/deals/page.tsx:22-41`

3. **数据一致性风险**
   - 首页组件（FeaturedProducts, HotProducts）使用 `slice(0, 4)` 限制显示
   - 专区页（deals）应该显示所有数据，但可能使用了不同的过滤逻辑
   - 需要确保 API 返回的数据与前端显示逻辑一致

### 1.2 Server/Client Component 混用检查

#### ✅ 正确的分离
- `app/layout.tsx` → Server Component
- `components/ClientLayout.tsx` → Client Component（包裹所有交互逻辑）
- `components/Header/index.tsx` → Client Component

#### ⚠️ 需要修复
- `app/build-center/layout.tsx` → 应该改为 Server Component，Tab 逻辑移到 Client Component

## 二、架构分层现状

### 第 1 层：Root Layout ✅
- **文件**: `app/layout.tsx`
- **状态**: ✅ 正确
- **内容**: 只有 html/body，导入 ClientLayout
- **禁止项**: ✅ 无任何逻辑、无 use client

### 第 2 层：Shell Layout ⚠️
- **文件**: `app/build-center/layout.tsx`
- **状态**: ❌ 需要修复
- **问题**: 使用了 `'use client'` 和 `usePathname()`
- **修复方案**: 改为 Server Component，Tab 切换移到独立的 Client Component

### 第 3 层：Client Shell ✅
- **文件**: `components/ClientLayout.tsx`
- **状态**: ✅ 正确
- **内容**: 包裹 Header 和所有 Providers

### 第 4 层：Page ⚠️
- **文件**: `app/deals/page.tsx`
- **状态**: ⚠️ 需要优化
- **问题**: 使用 state 管理 activeSection，应该完全由 URL 驱动

## 三、专区动线规则检查

### 3.1 URL 格式规范 ✅
- 今日特价: `/deals?from=today` ✅
- 热销商品: `/deals?from=hot` ✅
- 新品上架: `/deals?from=new` ✅
- 超级特惠: `/deals?from=super` ✅

### 3.2 "查看更多"链接检查 ✅
- `components/FeaturedProducts/index.tsx:69` → `/deals?from=today` ✅
- `components/HotProducts/index.tsx:75` → `/deals?from=hot` ✅
- `components/NewProducts/index.tsx:67` → `/deals?from=new` ✅
- `components/Header/index.tsx:77,305` → `/deals?from=super` ✅

### 3.3 数据一致性检查 ⚠️
- 首页显示：`slice(0, 4)` 限制前 4 个
- 专区页显示：应该显示所有数据
- **风险**: 如果 API 返回顺序不一致，可能导致首页和专区页显示不同

## 四、修复计划

### 4.1 立即修复（高优先级）

1. **修复 build-center/layout.tsx**
   - 移除 `'use client'`
   - 移除 `usePathname()` 逻辑
   - 创建独立的 Client Component 处理 Tab 切换

2. **重构 deals/page.tsx**
   - 移除 `activeSection` state
   - 完全由 URL 参数 `searchParams.get('from')` 驱动
   - 确保数据加载逻辑与 URL 参数完全一致

### 4.2 数据一致性验证

1. 验证 API 返回顺序：
   - `/api/home/daily-deals` 按 `order_index` 排序
   - `/api/home/hot-products` 按 `order_index` 排序
   - 确保首页和专区页使用相同的排序逻辑

2. 验证数据过滤：
   - 首页：`slice(0, 4)` 取前 4 个
   - 专区页：显示所有数据（不过滤数量）

## 五、安全边界说明

### 5.1 修改前端页面的安全边界

#### ✅ 可以安全修改
- `components/*` 下的所有 Client Components
- `app/*/page.tsx` 中的 Client Components（使用 `'use client'`）
- 样式文件（`app/globals.css`）

#### ❌ 禁止修改
- `app/layout.tsx` - 只能修改 metadata 和基本结构
- 任何 layout.tsx 中添加 `'use client'` 或 hooks
- 在 Server Components 中导入 Client Components（必须通过边界组件）

### 5.2 添加新功能的安全规则

1. **新页面**:
   - 创建 `app/[route]/page.tsx`
   - 如果是 Server Component，可以直接使用
   - 如果需要交互，使用 `'use client'`

2. **新布局**:
   - 创建 `app/[route]/layout.tsx`
   - **必须是 Server Component**（无 `'use client'`）
   - 如果需要交互逻辑，创建独立的 Client Component

3. **新组件**:
   - 默认创建为 Client Component（`'use client'`）
   - 如果不需要交互，可以创建为 Server Component

### 5.3 修改现有功能的安全检查清单

在修改任何文件前，检查：
- [ ] 如果是 layout.tsx，确认没有 `'use client'`
- [ ] 如果是 layout.tsx，确认没有使用 hooks（useState, useEffect, useRouter 等）
- [ ] 如果修改了数据加载逻辑，确认首页和专区页使用相同的 API 和过滤逻辑
- [ ] 如果修改了路由逻辑，确认使用 URL 参数而不是 state

## 六、已完成的重构说明

### 6.1 修复 build-center/layout.tsx ✅

**修复前**:
- 使用了 `'use client'`
- 使用了 `usePathname()` hook
- 在 layout 中直接处理路由逻辑

**修复后**:
- 改为纯 Server Component（无 `'use client'`）
- 创建独立的 `components/build-center/BuildCenterTabs.tsx` Client Component
- Tab 切换逻辑完全由 URL 驱动（通过 Link 组件）

**影响**:
- ✅ 消除了 layout 中的 client-side 逻辑
- ✅ 符合 Next.js App Router 架构规范
- ✅ 提高了构建稳定性

### 6.2 重构 deals/page.tsx ✅

**修复前**:
- 使用 `useState` 管理 `activeSection`
- 使用 `useEffect` 从 URL 同步到 state
- 存在 state 和 URL 不同步的风险

**修复后**:
- 完全由 URL 参数驱动：`const activeSection = searchParams.get('from') || 'all'`
- 移除了 `activeSection` state
- 移除了同步 URL 到 state 的 `useEffect`

**影响**:
- ✅ 消除了 state 和 URL 不同步的风险
- ✅ 刷新页面后状态保持一致（通过 URL）
- ✅ 符合"URL 驱动"的架构原则

### 6.3 验证"查看更多"链接 ✅

所有"查看更多"链接已验证，均使用正确的 URL 格式：
- ✅ `components/FeaturedProducts/index.tsx` → `/deals?from=today`
- ✅ `components/HotProducts/index.tsx` → `/deals?from=hot`
- ✅ `components/NewProducts/index.tsx` → `/deals?from=new`
- ✅ `components/Header/index.tsx` → `/deals?from=super`

## 七、后续维护建议

1. **代码审查检查点**:
   - 所有 layout.tsx 必须是 Server Component
   - 所有路由逻辑必须使用 URL 参数
   - 所有"查看更多"链接必须使用标准 URL 格式

2. **测试检查点**:
   - 修改 UI 后，验证 CSS/JS chunk 正常加载
   - 验证"查看更多"跳转后数据一致性
   - 验证页面刷新后状态保持（通过 URL）

3. **监控指标**:
   - `_next/static` 下的资源 404 错误
   - 页面白屏率
   - 路由跳转错误率

