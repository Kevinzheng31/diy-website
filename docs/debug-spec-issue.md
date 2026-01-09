# 调试 spec 字段问题指南

## 问题现象
- 前端显示 `spec: {}`，`specKeys: Array(0)`
- 页面显示"配置清单未填写"

## 调试步骤

### 1. 检查服务器控制台日志

查看运行 `npm run dev` 的终端，查找以下日志：

```
[BUILD SPEC] Raw data from DB: {
  spec: ...,
  specType: ...,
  specIsString: ...,
  specStringPreview: ...
}
```

**关键检查点**:
- `specType` 是什么？（应该是 `'object'` 或 `'string'`）
- 如果 `specType` 是 `'string'`，查看 `specStringPreview` 的内容
- 如果 `specType` 是 `'object'`，查看 `spec` 的内容

### 2. 检查数据库中的实际数据

在 Supabase Dashboard 中：
1. 进入 Table Editor
2. 选择 `home_recommend_builds` 表
3. 找到 ID 为 `9071232b-194a-43f6-b2d2-8ba4a68ec598` 的记录
4. 查看 `spec` 字段的值

**可能的情况**:
- `{}` - 空对象（说明数据确实没有保存）
- `null` - 空值
- `{"cpu":"e5 2666v3","gpu":"rx580",...}` - 有数据（说明问题在 API 或前端）

### 3. 检查浏览器控制台日志

查看浏览器控制台，查找：
```
[BUILD SPEC] API response - Full data: {
  spec: ...,
  specType: ...,
  specKeys: ...
}
```

**关键检查点**:
- `spec` 的值是什么？
- `specType` 是什么？
- `specKeys` 数组是否为空？

### 4. 如果数据库中有数据但 API 返回空

可能原因：
1. Supabase 查询时 JSONB 被序列化为字符串
2. API 解析失败
3. 数据格式不正确

**解决方案**:
- 检查服务器日志中的 `[BUILD SPEC] Parsed string to object` 日志
- 如果看到解析错误，检查 JSON 格式是否正确

### 5. 如果数据库中就是空的

可能原因：
1. 后台保存时没有正确写入
2. 数据被清空了

**解决方案**:
- 检查后台 PUT API 的日志
- 重新在后台保存一次配置

## 快速验证 SQL

在 Supabase SQL Editor 中执行：

```sql
SELECT 
  id,
  title,
  spec,
  pg_typeof(spec) as spec_type,
  spec::text as spec_text
FROM home_recommend_builds
WHERE id = '9071232b-194a-43f6-b2d2-8ba4a68ec598';
```

这会显示：
- `spec` 的实际值
- `spec` 的数据类型
- `spec` 的文本表示

