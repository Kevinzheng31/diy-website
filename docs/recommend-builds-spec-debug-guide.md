# 装机推荐 spec 字段调试和修复指南

> **调试日期**: 2024  
> **问题**: 详情页显示"配置清单未填写"，但后台已保存 spec

---

## 🔍 调试步骤

### 步骤 1: 查看服务器日志

访问详情页后，查看服务器控制台（不是浏览器控制台），查找以下日志：

#### 1.1 API 日志（`/api/home/recommend-builds/[id]`）

```
[BUILD SPEC] Raw data from DB: {
  id: '...',
  title: '...',
  spec: {...},  // ← 检查这里的值
  specType: 'object',
  specIsNull: false,
  specIsUndefined: false,
  specKeys: ['cpu', 'gpu', ...]  // ← 检查是否有键
}

[BUILD SPEC] Processed data: {
  spec: {...},
  specType: 'object',
  specKeys: ['cpu', 'gpu', ...],
  specValues: ['Intel i5-13400F', 'RTX 4060', ...]  // ← 检查值
}
```

#### 1.2 后台 PUT 日志（`/api/admin/recommendations/[id]`）

```
[BUILD SPEC] Admin PUT - Writing spec: {
  id: '...',
  specFromBody: {...},  // ← 检查前端发送的值
  specType: 'object',
  specKeys: ['cpu', 'gpu', ...],
  specToWrite: {...}  // ← 检查要写入的值
}

[BUILD SPEC] Admin PUT - After update: {
  id: '...',
  spec: {...},  // ← 检查数据库返回的值
  specType: 'object',
  specKeys: ['cpu', 'gpu', ...]
}
```

#### 1.3 前端日志（浏览器控制台）

```
[BUILD SPEC] API response: {
  spec: {...},  // ← 检查 API 返回的值
  specType: 'object',
  specIsNull: false,
  specKeys: ['cpu', 'gpu', ...],
  specValues: ['Intel i5-13400F', 'RTX 4060', ...]
}

[BUILD SPEC] Frontend check: {
  spec: {...},
  specType: 'object',
  specIsNull: false,
  specKeys: ['cpu', 'gpu', ...],
  specKeysLength: 2,  // ← 检查键的数量
  hasSpec: true  // ← 检查判断结果
}
```

---

## 🔧 根据日志结果修复

### 情况 A: 数据库里就是 null

**症状**:
```
[BUILD SPEC] Raw data from DB: {
  spec: null,  // ❌ 数据库返回 null
  specIsNull: true
}
```

**原因**: 后台 PUT 没有正确写入 spec

**修复**: 检查后台 PUT API 的写入逻辑

**检查点**:
1. 后台表单是否正确发送 `spec` 字段
2. `buildSpecJson()` 函数是否正确组装 JSON
3. PUT API 是否正确接收和处理 `spec`

**修复代码**（如果 PUT API 有问题）:
```typescript
// 确保 spec 被正确写入
if (body.spec !== undefined) {
  updateData.spec = body.spec || {}
  // 如果是空对象，也要写入（不要跳过）
}
```

---

### 情况 B: 数据库正确，API 返回 null / {}

**症状**:
```
[BUILD SPEC] Raw data from DB: {
  spec: { cpu: 'Intel i5-13400F', ... },  // ✅ 数据库有值
  specKeys: ['cpu', 'gpu', ...]
}

[BUILD SPEC] Processed data: {
  spec: {},  // ❌ 但处理后变成空对象
  specKeys: []
}
```

**原因**: API 处理逻辑错误，将有效值转换为空对象

**修复**: 修改 API 的处理逻辑

**修复代码**:
```typescript
// 修复前（错误）:
const processedData = {
  ...data,
  spec: data.spec || {}  // ❌ 如果 data.spec 是 null，会变成 {}
}

// 修复后（正确）:
const processedData = {
  ...data,
  spec: data.spec ?? {}  // ✅ 使用 ?? 而不是 ||
}
```

**注意**: 如果数据库返回的是 JSONB 对象，应该直接使用，不需要转换。

---

### 情况 C: API 正确，前端仍然判断为空

**症状**:
```
[BUILD SPEC] API response: {
  spec: { cpu: 'Intel i5-13400F', ... },  // ✅ API 返回正确
  specKeys: ['cpu', 'gpu', ...]
}

[BUILD SPEC] Frontend check: {
  spec: {},  // ❌ 但前端判断为空
  specKeys: [],
  hasSpec: false
}
```

**原因**: 前端判断逻辑错误

**修复**: 修改前端的判断逻辑

**修复代码**（已修复）:
```typescript
// 修复前（可能的问题）:
const spec = build.spec || {}
const hasValidSpec = Object.values(spec).some(...)  // ❌ 如果 spec 是 null，会变成 {}

// 修复后（正确）:
const spec = build.spec || {}
const hasSpec = spec && Object.keys(spec).length > 0  // ✅ 先检查是否有键
const hasValidSpec = hasSpec && Object.values(spec).some(
  value => value && typeof value === 'string' && value.trim() !== ''
)
```

---

## ✅ 最终目标

**判断逻辑**:
```typescript
// 1. 检查是否有 spec 对象
const spec = build.spec || {}

// 2. 检查是否有键（至少 1 个）
const hasSpec = spec && Object.keys(spec).length > 0

// 3. 检查是否有非空值
const hasValidSpec = hasSpec && Object.values(spec).some(
  value => value && typeof value === 'string' && value.trim() !== ''
)

// 4. 如果有有效值，显示配置清单
if (hasValidSpec) {
  // 显示配置清单
} else {
  // 显示"配置清单未填写"
}
```

**预期行为**:
- ✅ 当 spec 中至少有 1 个键且有非空值时，展示配置清单列表
- ✅ 当 spec 为空对象或所有值为空时，显示"配置清单未填写"

---

## 📝 调试检查清单

- [ ] 查看服务器日志（API 日志）
- [ ] 查看浏览器控制台（前端日志）
- [ ] 检查数据库中的 spec 值（Supabase Dashboard）
- [ ] 检查后台 PUT 请求的 body（Network 面板）
- [ ] 检查 API 返回的 spec 值（Network 面板）
- [ ] 检查前端接收的 spec 值（浏览器控制台）
- [ ] 根据日志结果执行对应的修复方案

---

**调试完成后**: 请移除所有 `console.log` 调试日志，保持代码整洁。

