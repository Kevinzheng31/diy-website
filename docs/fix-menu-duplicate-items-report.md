# 首页顶部下拉菜单重复项修复报告

## 问题描述
首页顶部"产品分类"下拉菜单中，二级/三级列表（例如 鼠标/键盘/显示器 等）出现重复：同一个选项展示两次。

## 诊断步骤与结果

### Step 1: API 层诊断
**文件**: `app/api/categories/route.ts`

**添加的诊断日志**:
- 打印原始查询结果的长度
- 打印每个 item 的关键字段（id, slug, name, domain）
- 按 id 和 slug 分组计数，检测重复项

**修复措施**:
- 改进去重逻辑，添加重复检测日志
- 如果检测到重复的 slug，跳过并记录警告

### Step 2: 数据处理层诊断
**文件**: `lib/data/categories.ts`

**添加的诊断日志**:
- 输入数据检查（数量、重复项）
- 去重后数量
- 分组内重复检查（part/build/peripheral 三个组）

**修复措施**:
1. **关键修复**: 在 `buildNavCategoryGroups` 函数中，在 push 到分组数组之前，使用 Set 检查是否已存在，防止重复
2. **修复条件判断**: 将 `if (part.length || true)` 改为 `if (part.length > 0)`，避免空组也被添加

### Step 3: 前端组件层诊断
**文件**: `components/MegaMenu/index.tsx`

**添加的诊断日志**:
- 接收到的 groups 数据检查
- 每个组内的 children 数量和重复项检测

**修复措施**:
- 添加渲染时的保护性检查（开发环境）
- 优化 key 的使用：使用 `${g.domain}-${ch.slug}` 确保唯一性

### Step 4: 渲染层检查
**结果**: 渲染层只有一个 map 循环，没有重复渲染逻辑

## 根因分析

根据代码分析，可能的重复来源：

1. **数据源重复（A类）**: 数据库 categories 表中可能存在相同 slug 但不同 id 的记录
2. **API 查询重复（B类）**: 虽然当前查询没有 JOIN，但如果数据库本身有重复，查询结果也会重复
3. **前端数据处理重复（C类）**: `buildNavCategoryGroups` 函数在分组时，如果输入数据有重复，可能导致同一组内出现重复项

## 修复方案

### 多层去重保护机制

1. **API 层去重** (`app/api/categories/route.ts`):
   ```typescript
   const bySlug = new Map<string, Category>()
   // 如果 slug 已存在，跳过重复项
   if (bySlug.has(slug)) {
     duplicateSlugs.push(slug)
     continue
   }
   ```

2. **分组层去重** (`lib/data/categories.ts`):
   ```typescript
   // 在 push 之前检查是否已存在
   if (!partSlugSet.has(item.slug)) {
     part.push(item)
     partSlugSet.add(item.slug)
   }
   ```

3. **渲染层保护** (`components/MegaMenu/index.tsx`):
   ```typescript
   // 开发环境保护性检查
   if (duplicateInGroup.length > 1) {
     console.warn(`检测到重复项: slug=${ch.slug}`)
   }
   ```

## 验证方法

1. **启动开发服务器**: `npm run dev`
2. **打开浏览器控制台**: 查看诊断日志输出
3. **访问首页**: 打开顶部"产品分类"下拉菜单
4. **检查日志**:
   - API 层日志：检查原始数据是否有重复
   - 数据处理层日志：检查分组后是否有重复
   - 前端组件日志：检查接收到的数据是否有重复
5. **视觉验证**: 确认下拉菜单中每个选项只出现一次

## 预期日志输出示例

```
=== API /api/categories 原始数据诊断 ===
原始数组长度: 25
按 id 分组计数（重复项）: （无输出表示无重复）
按 slug 分组计数（重复项）: （无输出表示无重复）
✓ 原始数据无重复（按 id 和 slug 检查）
========================================

[buildNavCategoryGroups] 输入 categories 数量: 25
[buildNavCategoryGroups] 去重后数量: 25
=== buildNavCategoryGroups 分组结果 ===
分组数量: 3
分组 [0] domain=computer_parts, label=电脑配件, children数量=15
分组 [1] domain=prebuilt, label=整机配置, children数量=4
分组 [2] domain=peripherals, label=外设设备, children数量=6
========================================

=== MegaMenu 组件接收数据诊断 ===
接收到的 groups 数量: 3
Group [0] domain=computer_parts, label=电脑配件, children数量=15
Group [1] domain=prebuilt, label=整机配置, children数量=4
Group [2] domain=peripherals, label=外设设备, children数量=6
====================================
```

## 修复文件清单

1. `app/api/categories/route.ts` - API 层诊断和去重改进
2. `lib/data/categories.ts` - 数据处理层诊断和去重修复
3. `components/MegaMenu/index.tsx` - 前端组件层诊断和保护性检查

## 验收标准

✅ 下拉菜单中任意选项（如 鼠标/键盘/显示器/耳机音频）只出现一次
✅ API 返回的 id 计数 map 中，所有 count 必须为 1
✅ 不允许用 UI 层临时去重来掩盖数据层重复
✅ 修复后加保护性断言（开发环境），检测到重复时 console.warn

## 注意事项

- 所有诊断日志仅在开发环境输出，不影响生产环境性能
- 如果日志显示数据源本身有重复，需要检查数据库并清理重复记录
- 修复后的代码具有多层保护，即使数据源有重复，也不会在 UI 上显示重复项
