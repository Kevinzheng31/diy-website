# 前端修改安全边界说明

## 一、修改前端页面的安全边界

### ✅ 可以安全修改（不会影响构建）

#### 1. Client Components（components/*）
- **位置**: `components/**/*.tsx`
- **特征**: 文件顶部有 `'use client'`
- **可以修改**:
  - 组件内部逻辑
  - 样式和 UI
  - 事件处理
  - 状态管理（useState, useEffect 等）
- **示例**: `components/ProductCard/index.tsx`, `components/Header/index.tsx`

#### 2. Page Components（app/*/page.tsx）
- **位置**: `app/**/page.tsx`
- **特征**: 如果是 Client Component，文件顶部有 `'use client'`
- **可以修改**:
  - 页面内容
  - 数据加载逻辑（在 useEffect 中）
  - UI 渲染逻辑
- **注意**: 如果是 Server Component，不能使用 hooks

#### 3. 样式文件
- **位置**: `app/globals.css`, `tailwind.config.ts`
- **可以修改**: 所有样式相关配置

#### 4. 工具函数
- **位置**: `utils/**/*.ts`
- **可以修改**: 所有工具函数逻辑

### ❌ 禁止修改（会导致构建失败）

#### 1. Root Layout（app/layout.tsx）
- **禁止项**:
  - ❌ 添加 `'use client'`
  - ❌ 使用任何 hooks（useState, useEffect, useRouter 等）
  - ❌ 导入 Client Components（必须通过 ClientLayout）
  - ❌ 添加业务逻辑
- **只能修改**:
  - ✅ metadata（title, description）
  - ✅ html lang 属性
  - ✅ body className

#### 2. 任何 Layout 文件（app/*/layout.tsx）
- **禁止项**:
  - ❌ 添加 `'use client'`
  - ❌ 使用任何 hooks
  - ❌ 添加路由判断逻辑（应该移到 Client Component）
- **只能修改**:
  - ✅ 基本结构（div, section 等）
  - ✅ 导入 Server Components
  - ✅ 导入独立的 Client Components（用于交互）

#### 3. Server Components 中导入 Client Components
- **禁止**: 直接在 Server Component 中导入 Client Component
- **正确方式**: 通过边界组件（如 ClientLayout）导入

## 二、添加新功能的安全规则

### 2.1 添加新页面

#### 步骤 1: 创建 page.tsx
```typescript
// app/new-page/page.tsx
'use client'  // 如果需要交互

export default function NewPage() {
  // 页面内容
}
```

#### 步骤 2: 检查是否需要 layout
- 如果只需要基本结构，不需要创建 layout
- 如果需要特殊布局，创建 `app/new-page/layout.tsx`（必须是 Server Component）

### 2.2 添加新布局

#### 规则
1. **必须是 Server Component**（无 `'use client'`）
2. **不能使用 hooks**
3. **如果需要交互，创建独立的 Client Component**

#### 示例
```typescript
// app/new-section/layout.tsx
import InteractiveTabs from '@/components/new-section/InteractiveTabs'

export default function NewSectionLayout({ children }) {
  return (
    <div>
      <InteractiveTabs />  {/* Client Component */}
      {children}
    </div>
  )
}
```

### 2.3 添加新组件

#### 默认规则
- **默认创建为 Client Component**（添加 `'use client'`）
- 如果不需要交互，可以创建为 Server Component

#### 示例
```typescript
// components/NewComponent/index.tsx
'use client'

export default function NewComponent() {
  // 组件逻辑
}
```

## 三、修改现有功能的安全检查清单

在修改任何文件前，请检查以下清单：

### 3.1 Layout 文件检查
- [ ] 确认文件是 `app/**/layout.tsx`
- [ ] 确认没有 `'use client'`
- [ ] 确认没有使用 hooks（useState, useEffect, useRouter, usePathname 等）
- [ ] 确认没有导入 Client Components（除非通过边界组件）

### 3.2 路由逻辑检查
- [ ] 确认使用 URL 参数而不是 state 管理路由状态
- [ ] 确认"查看更多"链接使用标准 URL 格式（`/deals?from=today`）
- [ ] 确认刷新页面后状态保持一致（通过 URL）

### 3.3 数据一致性检查
- [ ] 如果修改了数据加载逻辑，确认首页和专区页使用相同的 API
- [ ] 确认首页和专区页使用相同的排序逻辑（`order_index`）
- [ ] 确认首页使用 `slice(0, 4)` 限制，专区页显示所有数据

### 3.4 构建稳定性检查
- [ ] 修改后运行 `npm run dev` 验证构建成功
- [ ] 检查浏览器控制台是否有 404 错误（`_next/static` 下的资源）
- [ ] 验证页面正常渲染，CSS/JS 正常加载

## 四、常见错误和修复方法

### 错误 1: Layout 中使用 'use client'
**错误示例**:
```typescript
// app/section/layout.tsx
'use client'  // ❌ 错误

export default function SectionLayout({ children }) {
  const pathname = usePathname()  // ❌ 错误
  // ...
}
```

**修复方法**:
1. 移除 `'use client'`
2. 创建独立的 Client Component 处理交互逻辑
3. 在 layout 中导入该 Client Component

### 错误 2: 使用 state 管理路由状态
**错误示例**:
```typescript
const [activeSection, setActiveSection] = useState('today')

useEffect(() => {
  const from = searchParams.get('from')
  setActiveSection(from || 'today')
}, [searchParams])
```

**修复方法**:
```typescript
// 直接由 URL 驱动
const activeSection = searchParams.get('from') || 'today'
```

### 错误 3: 首页和专区页数据不一致
**错误示例**:
- 首页: 使用 `slice(0, 4)` 取前 4 个
- 专区页: 使用不同的 API 或过滤逻辑

**修复方法**:
- 确保使用相同的 API
- 确保使用相同的排序逻辑
- 首页限制数量，专区页显示所有

## 五、测试检查点

### 5.1 修改 UI 后
- [ ] 页面正常渲染
- [ ] CSS/JS 正常加载（无 404）
- [ ] 交互功能正常

### 5.2 修改路由后
- [ ] "查看更多"跳转正确
- [ ] 刷新页面后状态保持
- [ ] URL 参数正确传递

### 5.3 修改数据加载后
- [ ] 首页显示正确
- [ ] 专区页显示正确
- [ ] 首页和专区页数据一致

## 六、紧急修复流程

如果修改后出现以下问题：

### 问题 1: 页面白屏 + CSS/JS 404
**可能原因**: Layout 文件被污染
**修复步骤**:
1. 检查所有 `app/**/layout.tsx` 文件
2. 确认没有 `'use client'` 或 hooks
3. 删除 `.next` 目录
4. 重新运行 `npm run dev`

### 问题 2: "查看更多"跳转后数据不一致
**可能原因**: 使用 state 管理路由状态
**修复步骤**:
1. 检查 `app/deals/page.tsx`
2. 确认完全由 URL 参数驱动
3. 移除所有路由相关的 state

### 问题 3: 修改 UI 后全站崩溃
**可能原因**: 在 Server Component 中导入 Client Component
**修复步骤**:
1. 检查修改的文件
2. 确认 Server/Client Component 边界正确
3. 使用边界组件（如 ClientLayout）导入 Client Components

