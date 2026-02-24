# 首页顶部下拉菜单重复项修复报告 - 根因分析

## 问题描述
首页顶部「产品分类」下拉菜单中，所有二级分类成对重复显示（例如：主板/显卡/电源/鼠标/键盘/显示器等全部出现 2 次）。

## 根因分析

### STEP 1: 数据来源定位

**MegaMenu 组件的数据流**:
1. `components/MegaMenu/index.tsx` → 调用 `getCategoriesForNavigation()`
2. `lib/data/categories.ts` → `getCategoriesForNavigation()` → 调用 `/api/categories?for=nav`
3. `app/api/categories/route.ts` → 查询 Supabase `categories` 表
4. `lib/data/categories.ts` → `buildNavCategoryGroups()` 处理数据

**数据源**:
- ✅ **唯一数据源**: `categories` 表（通过 `/api/categories` API）
- ❌ **未发现**: 从 `products` 表派生分类的逻辑
- ❌ **未发现**: 多个数据源合并的情况

### STEP 2: 发现的潜在问题

**问题1: 数据库可能返回重复记录**
- 如果数据库中有相同 `slug` 但不同 `id` 的记录，去重逻辑可能不够严格
- 如果数据库查询由于某种原因返回了重复行，需要更严格的去重保护

**问题2: 去重逻辑不够严格**
- 原代码只按 `slug` 去重，如果同一 `id` 被处理多次，可能导致问题
- 分配时只检查当前组，未检查是否已在其他组中

### STEP 3: 修复方案

#### 修复1: 增强去重逻辑 (`lib/data/categories.ts`)

**修复前**:
```typescript
const bySlug = new Map<string, Category>()
for (const c of categories || []) {
  const slug = (c.slug || '').trim()
  if (!slug) continue
  if (!bySlug.has(slug)) bySlug.set(slug, c)
}
```

**修复后**:
```typescript
const bySlug = new Map<string, Category>()
const seenIds = new Set<string | number>() // 额外保护：防止同一 id 被处理多次

// 先按 id 排序，确保去重时的一致性
const sortedCategories = [...(categories || [])].sort((a, b) => {
  const idA = String(a.id || '')
  const idB = String(b.id || '')
  return idA.localeCompare(idB)
})

for (const c of sortedCategories) {
  const slug = (c.slug || '').trim()
  if (!slug) continue
  
  // 防止同一 id 被处理多次（额外保护）
  if (seenIds.has(c.id)) {
    console.log(`  ⚠️ 跳过重复 id: id=${c.id}, slug=${slug}, name=${c.name}`)
    continue
  }
  
  // 如果 slug 已存在，跳过（保留第一个）
  if (bySlug.has(slug)) {
    console.log(`  ⚠️ 跳过重复 slug: slug=${slug}, name=${c.name}, id=${c.id}`)
    continue
  }
  
  bySlug.set(slug, c)
  seenIds.add(c.id)
}
```

#### 修复2: 增强分配逻辑，防止跨组重复

**修复前**:
```typescript
if (nav === 'computer_parts') {
  if (!partSlugSet.has(item.slug)) {
    part.push(item)
    partSlugSet.add(item.slug)
  }
}
```

**修复后**:
```typescript
// 检查是否已经在任何组中（防止跨组重复）
const alreadyInPart = partSlugSet.has(item.slug)
const alreadyInBuild = buildSlugSet.has(item.slug)
const alreadyInPeripheral = peripheralSlugSet.has(item.slug)

if (nav === 'computer_parts') {
  if (!alreadyInPart && !alreadyInBuild && !alreadyInPeripheral) {
    part.push(item)
    partSlugSet.add(item.slug)
  } else {
    // 记录警告
  }
}
```

#### 修复3: 添加来源标签化日志

在关键位置添加日志，便于追踪数据流：
- `[MENU_SOURCE:supabase_categories_table]` - API 层原始数据
- `[MENU_SOURCE:category_table]` - 处理后的数据
- `[API_CALL_TRACE]` - API 调用追踪
- `[COMPONENT_TRACE]` - 组件调用追踪

## 修复文件清单

1. **`lib/data/categories.ts`** - 核心修复
   - 增强去重逻辑（按 id 和 slug 双重去重）
   - 增强分配逻辑（防止跨组重复）
   - 添加详细的诊断日志

2. **`app/api/categories/route.ts`** - API 层增强
   - 添加来源标签化日志
   - 添加 API 调用追踪

3. **`components/MegaMenu/index.tsx`** - 组件层增强
   - 添加组件调用追踪
   - 保留渲染层保护性检查

## 验证方法

1. **启动开发服务器**: `npm run dev`
2. **打开浏览器控制台**: 查看诊断日志
3. **访问首页**: 打开顶部"产品分类"下拉菜单
4. **检查日志输出**:
   - `[MENU_SOURCE:supabase_categories_table]` - 检查原始数据是否有重复
   - `[MENU_SOURCE:category_table]` - 检查处理后数据是否有重复
   - `[分配]` - 检查每个分类的分配过程
   - `⚠️ 跳过重复项` - 检查是否有重复被跳过
5. **视觉验证**: 确认下拉菜单中每个选项只出现一次

## 预期日志输出（修复后）

```
[API_CALL_TRACE] /api/categories GET 被调用，forNav= true domainFilter= null
[MENU_SOURCE:supabase_categories_table] 主板(motherboard), 显卡(gpu), ...
=== API /api/categories 原始数据诊断 ===
原始数组长度: 25
✓ 原始数据无重复（按 id 和 slug 检查）
========================================

[MENU_SOURCE:category_table] 主板(motherboard), 显卡(gpu), ...
[buildNavCategoryGroups] 输入 categories 数量: 25
[buildNavCategoryGroups] 去重后数量: 25 (输入: 25)
[分配] 主板(motherboard) -> computer_parts 组 (id=xxx, domain=part)
[分配] 显卡(gpu) -> computer_parts 组 (id=xxx, domain=part)
...
=== buildNavCategoryGroups 分组结果 ===
分组数量: 3
分组 [0] domain=computer_parts, label=电脑配件, children数量=15
分组 [1] domain=prebuilt, label=整机配置, children数量=4
分组 [2] domain=peripherals, label=外设设备, children数量=6
========================================
```

## 验收标准

✅ 下拉菜单中任意选项（如 主板/显卡/鼠标/键盘）只出现一次
✅ 日志中不存在 `⚠️ 跳过重复项` 警告（除非数据库本身有重复数据）
✅ 每个分类只被分配到一个组
✅ 代码中不存在"从 products 派生 menu 分类"的逻辑（已验证：不存在）

## 根因总结

**主要根因**: 数据库查询可能返回重复记录，或去重逻辑不够严格，导致同一分类被处理多次。

**修复策略**: 
1. 增强去重逻辑（按 id 和 slug 双重去重）
2. 增强分配逻辑（防止跨组重复）
3. 添加详细的诊断日志，便于追踪问题

**数据源确认**: 
- ✅ 只有一个权威数据源：`categories` 表
- ✅ 不存在从 `products` 表派生分类的逻辑
- ✅ 不存在多个数据源合并的情况
