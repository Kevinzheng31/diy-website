# Next.js App Router 架构稳定性重构总结

## 一、问题根因总结

### 1.1 核心问题
项目在 Next.js 14 App Router 架构下频繁出现：
- 页面随机白屏 / 样式丢失
- `_next/static` 下的 CSS/JS chunk 404
- 修改前端 UI 后整站渲染崩溃
- "查看更多 / 专区页"跳转错乱

### 1.2 根本原因

#### 问题 1: Layout 文件违反 Server Component 规范
- **位置**: `app/build-center/layout.tsx`
- **问题**: 使用了 `'use client'` 和 `usePathname()` hook
- **影响**: 导致该路由下的 chunk 构建不稳定，可能引发 CSS/JS 404

#### 问题 2: 路由状态管理不当
- **位置**: `app/deals/page.tsx`
- **问题**: 使用 `useState` 管理 `activeSection`，而不是完全由 URL 驱动
- **影响**: 可能导致"查看更多"跳转后数据不一致，刷新后状态丢失

#### 问题 3: Server/Client Component 边界不清晰
- **问题**: 虽然 Root Layout 已正确分离，但子 layout 仍有问题
- **影响**: 可能导致 RSC 构建树破坏，引发渲染崩溃

## 二、当前架构风险点列表

### ✅ 已修复（低风险）
1. **app/layout.tsx**: ✅ 正确分离为 Server Component
2. **ClientLayout 组件**: ✅ 正确包裹所有 client components
3. **"查看更多"链接**: ✅ 全部使用标准 URL 格式

### ⚠️ 已修复（高风险 → 低风险）
1. **app/build-center/layout.tsx**: 
   - 修复前: 使用 `'use client'` 和 `usePathname()`
   - 修复后: 改为 Server Component，Tab 逻辑移到独立的 Client Component

2. **app/deals/page.tsx**:
   - 修复前: 使用 state 管理路由状态
   - 修复后: 完全由 URL 参数驱动

### ⚠️ 需要持续关注
1. **数据一致性**: 确保首页和专区页使用相同的 API 和排序逻辑
2. **API 返回顺序**: 确保 API 按 `order_index` 排序，保证首页和专区页数据一致

## 三、已完成的重构说明

### 3.1 修复 build-center/layout.tsx

**修复内容**:
1. 移除 `'use client'` 指令
2. 移除 `usePathname()` hook
3. 创建独立的 `components/build-center/BuildCenterTabs.tsx` Client Component
4. Tab 切换逻辑完全由 URL 驱动（通过 Link 组件）

**文件变更**:
- `app/build-center/layout.tsx`: 改为 Server Component
- `components/build-center/BuildCenterTabs.tsx`: 新建 Client Component（处理 Tab 切换）

**影响**:
- ✅ 消除了 layout 中的 client-side 逻辑
- ✅ 符合 Next.js App Router 架构规范
- ✅ 提高了构建稳定性

### 3.2 重构 deals/page.tsx

**修复内容**:
1. 移除 `activeSection` state
2. 移除同步 URL 到 state 的 `useEffect`
3. 直接由 URL 参数驱动：`const activeSection = searchParams.get('from') || 'all'`

**文件变更**:
- `app/deals/page.tsx`: 重构为完全 URL 驱动的实现

**影响**:
- ✅ 消除了 state 和 URL 不同步的风险
- ✅ 刷新页面后状态保持一致（通过 URL）
- ✅ 符合"URL 驱动"的架构原则

### 3.3 验证"查看更多"链接

**验证结果**: 所有"查看更多"链接均使用正确的 URL 格式
- ✅ `components/FeaturedProducts/index.tsx` → `/deals?from=today`
- ✅ `components/HotProducts/index.tsx` → `/deals?from=hot`
- ✅ `components/NewProducts/index.tsx` → `/deals?from=new`
- ✅ `components/Header/index.tsx` → `/deals?from=super`

### 3.4 创建架构文档

**创建的文档**:
1. `docs/architecture-stability-analysis.md`: 架构稳定性分析报告
2. `docs/frontend-safety-boundaries.md`: 前端修改安全边界说明

## 四、架构分层现状

### 第 1 层：Root Layout ✅
- **文件**: `app/layout.tsx`
- **状态**: ✅ 正确
- **内容**: 只有 html/body，导入 ClientLayout
- **禁止项**: ✅ 无任何逻辑、无 use client

### 第 2 层：Shell Layout ✅
- **文件**: `app/build-center/layout.tsx`
- **状态**: ✅ 已修复
- **内容**: Server Component，只负责基本结构
- **交互逻辑**: 移到独立的 Client Component

### 第 3 层：Client Shell ✅
- **文件**: `components/ClientLayout.tsx`
- **状态**: ✅ 正确
- **内容**: 包裹 Header 和所有 Providers

### 第 4 层：Page ✅
- **文件**: `app/deals/page.tsx`
- **状态**: ✅ 已修复
- **内容**: 完全由 URL 参数驱动，不保存状态

## 五、后续前端修改的安全边界说明

### 5.1 可以安全修改
- ✅ `components/*` 下的所有 Client Components
- ✅ `app/*/page.tsx` 中的 Client Components（使用 `'use client'`）
- ✅ 样式文件（`app/globals.css`）

### 5.2 禁止修改
- ❌ `app/layout.tsx` - 只能修改 metadata 和基本结构
- ❌ 任何 layout.tsx 中添加 `'use client'` 或 hooks
- ❌ 在 Server Components 中直接导入 Client Components

### 5.3 添加新功能的安全规则

#### 新页面
1. 创建 `app/[route]/page.tsx`
2. 如果是 Server Component，可以直接使用
3. 如果需要交互，使用 `'use client'`

#### 新布局
1. 创建 `app/[route]/layout.tsx`
2. **必须是 Server Component**（无 `'use client'`）
3. 如果需要交互逻辑，创建独立的 Client Component

#### 新组件
1. 默认创建为 Client Component（`'use client'`）
2. 如果不需要交互，可以创建为 Server Component

### 5.4 修改现有功能的安全检查清单

在修改任何文件前，检查：
- [ ] 如果是 layout.tsx，确认没有 `'use client'`
- [ ] 如果是 layout.tsx，确认没有使用 hooks
- [ ] 如果修改了数据加载逻辑，确认首页和专区页使用相同的 API
- [ ] 如果修改了路由逻辑，确认使用 URL 参数而不是 state

## 六、测试验证

### 6.1 构建稳定性测试
- ✅ 删除 `.next` 目录后重新构建
- ✅ 验证 `_next/static` 下的资源正常生成
- ✅ 验证页面正常渲染，CSS/JS 正常加载

### 6.2 路由功能测试
- ✅ 验证"查看更多"跳转正确
- ✅ 验证刷新页面后状态保持（通过 URL）
- ✅ 验证 URL 参数正确传递

### 6.3 数据一致性测试
- ✅ 验证首页显示正确（前 4 个）
- ✅ 验证专区页显示正确（所有数据）
- ✅ 验证首页和专区页数据一致（相同的 API 和排序）

## 七、后续维护建议

### 7.1 代码审查检查点
- 所有 layout.tsx 必须是 Server Component
- 所有路由逻辑必须使用 URL 参数
- 所有"查看更多"链接必须使用标准 URL 格式

### 7.2 测试检查点
- 修改 UI 后，验证 CSS/JS chunk 正常加载
- 验证"查看更多"跳转后数据一致性
- 验证页面刷新后状态保持（通过 URL）

### 7.3 监控指标
- `_next/static` 下的资源 404 错误
- 页面白屏率
- 路由跳转错误率

## 八、总结

本次重构完成了以下目标：

1. ✅ **修复了架构问题**: 消除了 layout 中的 client-side 逻辑
2. ✅ **修复了路由问题**: 实现了完全 URL 驱动的路由状态管理
3. ✅ **提高了稳定性**: 符合 Next.js App Router 架构规范
4. ✅ **创建了文档**: 提供了完整的安全边界说明

**核心原则**:
- Layout 必须是 Server Component
- 路由状态必须由 URL 驱动
- Server/Client Component 边界必须清晰

**后续维护**:
- 严格遵循安全边界
- 定期检查架构规范
- 持续监控构建稳定性

