# 装机推荐 spec 字段写入修复总结

> **修复日期**: 2024  
> **问题**: 后台保存推荐配置时，spec 无法写入数据库

---

## 🔧 修复内容

### 1. PUT API 修复 (`/api/admin/recommendations/[id]`)

**修复点**:
1. ✅ 确保 `spec` 字段被正确写入 JSONB
2. ✅ 过滤空值，只保留非空字符串值
3. ✅ 添加详细的调试日志

**关键代码**:
```typescript
// 处理 spec 字段：确保正确写入 JSONB
if (body.spec !== undefined) {
  if (body.spec && typeof body.spec === 'object' && !Array.isArray(body.spec)) {
    // 过滤掉空值，只保留非空字符串值
    const cleanedSpec: Record<string, string> = {}
    Object.entries(body.spec).forEach(([key, value]) => {
      if (value && typeof value === 'string' && value.trim() !== '') {
        cleanedSpec[key] = value.trim()
      }
    })
    updateData.spec = cleanedSpec
  } else {
    updateData.spec = {}
  }
}
```

### 2. 前端调试日志

**添加位置**: `app/admin/(protected)/home/build-recommendations/page.tsx`

**日志内容**:
- 检查 `buildSpecJson()` 组装的 spec
- 检查完整的提交数据
- 检查 spec 的键和值

---

## 🔍 调试日志说明

### 前端日志（浏览器控制台）

```
[BUILD SPEC] Frontend - Before submit: {
  specData: { cpu: 'e5 2666v3', gpu: 'rx580', ... },
  specJson: { cpu: 'e5 2666v3', gpu: 'rx580', ... },
  specKeys: ['cpu', 'gpu', 'memory'],
  specValues: ['e5 2666v3', 'rx580', 'ddr3'],
  specStringified: '{"cpu":"e5 2666v3","gpu":"rx580","memory":"ddr3"}'
}

[BUILD SPEC] Frontend - Submit data: {
  hasSpec: true,
  spec: { cpu: 'e5 2666v3', gpu: 'rx580', ... },
  specType: 'object',
  specStringified: '{"cpu":"e5 2666v3","gpu":"rx580","memory":"ddr3"}'
}
```

### 后端日志（服务器控制台）

```
[BUILD SPEC] Admin PUT - Received body: {
  id: '...',
  hasSpec: true,
  spec: { cpu: 'e5 2666v3', gpu: 'rx580', ... },
  specType: 'object',
  specIsObject: true,
  specKeys: ['cpu', 'gpu', 'memory'],
  specStringified: '{"cpu":"e5 2666v3","gpu":"rx580","memory":"ddr3"}'
}

[BUILD SPEC] Admin PUT - Before writing to DB: {
  id: '...',
  specFromBody: { cpu: 'e5 2666v3', gpu: 'rx580', ... },
  specCleaned: { cpu: 'e5 2666v3', gpu: 'rx580', ... },
  specType: 'object',
  specIsObject: true,
  specKeys: ['cpu', 'gpu', 'memory'],
  specKeysLength: 3,
  specValues: ['e5 2666v3', 'rx580', 'ddr3'],
  specStringified: '{"cpu":"e5 2666v3","gpu":"rx580","memory":"ddr3"}'
}

[BUILD SPEC] Admin PUT - Update data to write: {
  id: '...',
  updateData: { spec: { cpu: 'e5 2666v3', gpu: 'rx580', ... }, ... },
  hasSpec: true,
  specInUpdateData: { cpu: 'e5 2666v3', gpu: 'rx580', ... },
  specStringified: '{"cpu":"e5 2666v3","gpu":"rx580","memory":"ddr3"}'
}

[BUILD SPEC] Admin PUT - After update (from DB): {
  id: '...',
  spec: { cpu: 'e5 2666v3', gpu: 'rx580', memory: 'ddr3' },
  specType: 'object',
  specIsNull: false,
  specIsUndefined: false,
  specKeys: ['cpu', 'gpu', 'memory'],
  specValues: ['e5 2666v3', 'rx580', 'ddr3'],
  specStringified: '{"cpu":"e5 2666v3","gpu":"rx580","memory":"ddr3"}'
}
```

---

## ✅ 验证步骤

### 步骤 1: 在后台填写配置

1. 登录管理员账号：`/admin/login`
2. 进入装机推荐管理：`/admin/home/build-recommendations`
3. 点击"编辑"或"新建推荐"
4. 填写配置清单：
   - CPU: `e5 2666v3`
   - 显卡: `rx580`
   - 内存: `ddr3`
5. 点击"更新"或"创建"

### 步骤 2: 查看前端日志（浏览器控制台）

打开浏览器开发者工具（F12）→ Console 标签，查找：
- `[BUILD SPEC] Frontend - Before submit`
- `[BUILD SPEC] Frontend - Submit data`

**预期结果**:
- ✅ `specJson` 应该包含填写的字段
- ✅ `specKeys` 应该包含 `['cpu', 'gpu', 'memory']`
- ✅ `specStringified` 应该是有效的 JSON 字符串

### 步骤 3: 查看后端日志（服务器控制台）

查看运行 `npm run dev` 的终端，查找：
- `[BUILD SPEC] Admin PUT - Received body`
- `[BUILD SPEC] Admin PUT - Before writing to DB`
- `[BUILD SPEC] Admin PUT - Update data to write`
- `[BUILD SPEC] Admin PUT - After update (from DB)`

**预期结果**:
- ✅ `specFromBody` 应该包含前端发送的值
- ✅ `specCleaned` 应该包含清理后的值
- ✅ `specKeysLength` 应该 > 0
- ✅ `After update` 中的 `spec` 应该包含写入的值

### 步骤 4: 验证数据库

1. 打开 Supabase Dashboard
2. 进入 Table Editor → `home_recommend_builds`
3. 找到刚更新的记录
4. 查看 `spec` 字段

**预期结果**:
```json
{
  "cpu": "e5 2666v3",
  "gpu": "rx580",
  "memory": "ddr3"
}
```

**不应该**:
- ❌ `{}`（空对象）
- ❌ `null`
- ❌ 缺失字段

### 步骤 5: 验证 API 返回

访问详情页 API：`/api/home/recommend-builds/{id}`

**预期返回**:
```json
{
  "data": {
    "id": "...",
    "title": "...",
    "spec": {
      "cpu": "e5 2666v3",
      "gpu": "rx580",
      "memory": "ddr3"
    }
  }
}
```

---

## 🐛 问题排查

### 如果前端日志显示 spec 为空

**检查**:
1. `specData` 是否正确填充
2. `buildSpecJson()` 是否正确过滤空值
3. 表单字段是否正确绑定到 `specData`

### 如果后端日志显示 spec 为 undefined

**检查**:
1. 前端是否正确发送 `spec` 字段
2. `JSON.stringify(submitData)` 是否正确序列化
3. 请求头 `Content-Type: application/json` 是否正确

### 如果数据库仍然是 {}

**检查**:
1. Supabase 的 JSONB 字段是否正确配置
2. 是否有 RLS 策略阻止写入
3. 是否有触发器或约束影响写入

---

## 📝 修复后的预期行为

**保存时**:
1. ✅ 前端组装 spec JSON（只包含非空值）
2. ✅ 发送到 PUT API
3. ✅ API 接收并清理 spec
4. ✅ 写入数据库 JSONB 字段
5. ✅ 数据库返回更新后的记录

**读取时**:
1. ✅ API 从数据库读取 spec
2. ✅ 返回给前端
3. ✅ 前端正确显示配置清单

---

**修复完成时间**: 2024  
**状态**: ✅ 已完成，待测试验证

