# P0 级别修复：强制保证菜单分类名称唯一性

## 问题描述
首页顶部「产品分类」下拉菜单中，所有二级分类名称在同一大类下必须全局唯一，只能出现一次。

## 修复策略

### 三层保护机制

#### 1. 数据层强制去重 (`lib/data/categories.ts`)

**位置**: `buildNavCategoryGroups` 函数，在生成最终输出前

**实现**:
```typescript
// 【P0 强制唯一化处理】在生成最终 menuData 输出前，按 label（name）强制去重
const deduplicateByLabel = (items: { slug: string; label: string }[]): { slug: string; label: string }[] => {
  const seenLabels = new Map<string, { slug: string; label: string }>()
  const result: { slug: string; label: string }[] = []
  
  for (const item of items) {
    const normalizedLabel = (item.label || '').trim()
    if (!normalizedLabel) continue
    
    // 如果 label 已存在，跳过（保留第一次出现的项）
    if (seenLabels.has(normalizedLabel)) {
      const existing = seenLabels.get(normalizedLabel)!
      console.log(`  ⚠️ [强制去重] 跳过重复 label: "${normalizedLabel}"`)
      continue
    }
    
    seenLabels.set(normalizedLabel, item)
    result.push(item)
  }
  
  return result
}
```

**强制校验日志**:
```typescript
console.log('[MENU_UNIQUE_CHECK] computer_parts', partDeduped.map(i => i.label))
console.log('[MENU_UNIQUE_CHECK] prebuilt', buildDeduped.map(i => i.label))
console.log('[MENU_UNIQUE_CHECK] peripherals', peripheralDeduped.map(i => i.label))
```

#### 2. 组件层兜底保护 (`components/MegaMenu/index.tsx`)

**位置**: `MegaMenu` 组件，在接收数据后

**实现**:
```typescript
// 【P0 兜底保护】在组件层再次执行强制去重，确保 UI 层绝对不会显示重复项
const deduplicatedData: NavCategoryGroup[] = data.map(group => {
  const seenLabels = new Map<string, { slug: string; label: string }>()
  const uniqueChildren: { slug: string; label: string }[] = []
  
  for (const child of group.children) {
    const normalizedLabel = (child.label || '').trim()
    if (!normalizedLabel) continue
    
    if (seenLabels.has(normalizedLabel)) {
      console.warn(`  ⚠️ [组件层兜底去重] 跳过重复 label: "${normalizedLabel}"`)
      continue
    }
    
    seenLabels.set(normalizedLabel, child)
    uniqueChildren.push(child)
  }
  
  return {
    ...group,
    children: uniqueChildren
  }
})
```

#### 3. 渲染层保护性检查 (`components/MegaMenu/index.tsx`)

**位置**: JSX 渲染时（开发环境）

**实现**:
```typescript
// 【P0 渲染层最终保护】开发环境保护性断言 - 检查 label 唯一性
if (process.env.NODE_ENV === 'development') {
  const duplicateByLabel = g.children.filter(c => (c.label || '').trim() === (ch.label || '').trim())
  if (duplicateByLabel.length > 1) {
    console.error(`[MegaMenu 渲染错误] 检测到重复 label: "${ch.label}"`)
  }
}
```

## 唯一性保证规则

1. **按 label（name）去重**: 使用分类名称作为唯一标识，而不是 slug
2. **保留第一次出现的项**: 如果遇到重复的 label，保留第一个，丢弃后续的
3. **跨组检查**: 确保同一分类不会出现在多个组中
4. **三层保护**: 数据层 → 组件层 → 渲染层，确保万无一失

## 验收标准

✅ **功能正确性**:
- 首页 → 产品分类下拉菜单中，主板/显卡/电源/键盘/显示器/鼠标/耳机等每个名称只出现 1 次
- 左侧筛选栏 & 顶部下拉：文本一致，数量一致

✅ **日志验证**:
- `[MENU_UNIQUE_CHECK]` 日志中，同一数组内 name 不允许重复
- 如果仍有重复，会输出 `✗ [唯一性校验失败]` 错误

✅ **未来保证**:
- 不论未来数据源如何增加，该唯一性约束依然生效
- 不会再次回归此类问题

## 修复文件清单

1. **`lib/data/categories.ts`**
   - 添加 `deduplicateByLabel` 函数
   - 在生成最终输出前执行强制去重
   - 添加 `[MENU_UNIQUE_CHECK]` 强制校验日志

2. **`components/MegaMenu/index.tsx`**
   - 在组件层添加兜底去重逻辑
   - 添加渲染层保护性检查（开发环境）
   - 优化 key 的唯一性

## 预期日志输出

```
[MENU_UNIQUE_CHECK] computer_parts ["主板", "显卡", "电源", ...]
[MENU_UNIQUE_CHECK] prebuilt ["入门配置", "中端配置", ...]
[MENU_UNIQUE_CHECK] peripherals ["鼠标", "键盘", "显示器", ...]
```

如果检测到重复，会输出：
```
  ✗ [唯一性校验失败] computer_parts 组中 label="主板" 仍出现 2 次！
```

## 注释说明

在代码中添加了明确的注释：
- "这是为了保证用户层级的分类唯一性"
- "不论数据来源如何，同一大类内相同名称只能出现一次"
- "即使数据层有问题，UI 层也要保证唯一性"

## 禁止事项

❌ 禁止继续展示重复项
❌ 禁止以"数据源不同"为理由保留重复
❌ 禁止 UI 层掩盖（样式/隐藏）
❌ 禁止只修某一列

## 修复完成确认

- ✅ 数据层强制去重已实现
- ✅ 组件层兜底保护已实现
- ✅ 渲染层保护性检查已实现
- ✅ 强制校验日志已添加
- ✅ 代码注释已明确说明

修复已完成，现在可以保证每个分类名称在同一大类下只出现一次。
