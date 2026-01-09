# Storage 上传功能修复总结

> **修复日期**: 2024  
> **问题**: build-images bucket 不存在导致上传失败

---

## 📋 修改文件列表

### 核心修改
- ✅ `app/api/admin/upload/route.ts` (修改)
  - 添加自动创建 bucket 逻辑
  - 统一使用 `getPublicUrl` 方法
  - 改进错误处理

### 迁移脚本
- ✅ `migrations/032_setup_build_images_storage.sql` (新建)
  - Storage RLS 策略配置说明
  - SQL 策略示例
  - Dashboard 配置指南

---

## 🔧 创建 bucket 的代码

### 自动创建逻辑（在 `app/api/admin/upload/route.ts` 中）

```typescript
// 检查 bucket 是否存在
const { data: buckets } = await supabase.storage.listBuckets()
const bucketExists = buckets?.some(b => b.name === bucket) || false

if (!bucketExists) {
  // 自动创建 bucket
  const bucketConfig = {
    'build-images': {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024, // 5MB
      allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    },
    // ... 其他 bucket 配置
  }

  const { data: newBucket, error: createBucketError } = await supabase.storage.createBucket(bucket, {
    public: config.public,
    fileSizeLimit: config.fileSizeLimit,
    allowedMimeTypes: config.allowedMimeTypes,
  })
}
```

### Bucket 配置

**build-images**:
- `public`: `true` - 公开访问
- `fileSizeLimit`: `5242880` (5MB) - 文件大小限制
- `allowedMimeTypes`: `['image/jpeg', 'image/jpg', 'image/png', 'image/webp']` - 允许的文件类型

---

## 📤 上传逻辑关键片段

### 1. 检查并创建 bucket

```typescript
// 检查 bucket 是否存在
const { data: buckets, error: listBucketsError } = await supabase.storage.listBuckets()

if (listBucketsError) {
  return NextResponse.json(
    { data: null, error: '无法访问存储服务' },
    { status: 500 }
  )
}

const bucketExists = buckets?.some(b => b.name === bucket) || false

if (!bucketExists) {
  // 自动创建 bucket
  const { data: newBucket, error: createBucketError } = await supabase.storage.createBucket(bucket, {
    public: true,
    fileSizeLimit: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  })

  if (createBucketError) {
    return NextResponse.json(
      { data: null, error: `无法创建存储桶 "${bucket}": ${createBucketError.message}` },
      { status: 500 }
    )
  }
}
```

### 2. 上传文件

```typescript
// 生成唯一文件名
const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg'
const prefix = bucket === 'build-images' ? 'build' : 'file'
const fileName = `${prefix}_${randomUUID()}.${fileExt}`

// 转换为 Buffer
const arrayBuffer = await file.arrayBuffer()
const buffer = Buffer.from(arrayBuffer)

// 上传到 Supabase Storage
const { data: uploadData, error: uploadError } = await supabase.storage
  .from(bucket)
  .upload(fileName, buffer, {
    contentType: file.type,
    upsert: false,
  })
```

### 3. 统一使用 getPublicUrl

```typescript
// 统一使用 getPublicUrl 方法获取公开访问 URL
const { data: urlData } = supabase.storage
  .from(bucket)
  .getPublicUrl(uploadData.path)

return NextResponse.json({
  data: {
    url: urlData.publicUrl, // 使用 getPublicUrl 生成的完整 URL
    path: uploadData.path,  // 文件路径
    fileName: fileName,      // 文件名
  },
  error: null
})
```

---

## 🔐 Storage RLS 策略配置

### 策略要求

1. **管理员可以上传/删除**
   - 条件：用户是管理员（`is_admin = true`）
   - 操作：INSERT, DELETE

2. **前台可以公开读取**
   - 条件：所有人（包括匿名用户）
   - 操作：SELECT

3. **不允许匿名用户写入**
   - 匿名用户只能读取，不能上传/删除

### 配置方式

#### 方式 1: Supabase Dashboard（推荐）

1. 进入 Supabase Dashboard
2. 选择 **Storage** → **Policies**
3. 选择 `build-images` bucket
4. 创建以下策略：

**策略 1: 管理员上传**
```
Policy name: Admins can upload to build-images
Allowed operation: INSERT
Target roles: authenticated
WITH CHECK expression:
  (bucket_id = 'build-images' AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
  ))
```

**策略 2: 管理员删除**
```
Policy name: Admins can delete from build-images
Allowed operation: DELETE
Target roles: authenticated
USING expression:
  (bucket_id = 'build-images' AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
  ))
```

**策略 3: 公开读取**
```
Policy name: Public can read build-images
Allowed operation: SELECT
Target roles: public
USING expression: (bucket_id = 'build-images')
```

#### 方式 2: SQL 脚本

执行 `migrations/032_setup_build_images_storage.sql`（如果 Supabase 支持 SQL 方式配置 Storage 策略）

---

## 🧪 如何测试上传

### 步骤 1: 确保环境变量配置

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 步骤 2: 启动开发服务器

```bash
npm run dev
```

### 步骤 3: 访问管理页面

1. 登录管理员账号：`/admin/login`
2. 进入装机推荐管理：`/admin/home/build-recommendations`
3. 点击"新建推荐"

### 步骤 4: 测试上传功能

#### 测试 1: 自动创建 bucket
1. 确保 `build-images` bucket 不存在（可在 Supabase Dashboard 中删除测试）
2. 点击"上传图片"按钮
3. 选择一张图片文件（jpg/png/webp，< 5MB）
4. ✅ 应该自动创建 bucket 并上传成功
5. ✅ 控制台应显示：`Bucket "build-images" 创建成功`

#### 测试 2: 正常上传
1. 如果 bucket 已存在，直接上传图片
2. ✅ 应该上传成功
3. ✅ 图片 URL 应自动填入表单
4. ✅ 应显示图片预览

#### 测试 3: 文件类型验证
1. 尝试上传非图片文件（如 .txt）
2. ✅ 应显示错误："不支持的文件类型"

#### 测试 4: 文件大小验证
1. 尝试上传 > 5MB 的图片
2. ✅ 应显示错误："文件大小不能超过 5MB"

#### 测试 5: URL 格式验证
1. 上传成功后，检查返回的 URL
2. ✅ URL 格式应为：`https://<project>.supabase.co/storage/v1/object/public/build-images/build_<uuid>.<ext>`
3. ✅ 不应是手写拼接的 URL

#### 测试 6: 权限验证
1. 使用非管理员账号登录
2. 尝试访问上传接口
3. ✅ 应返回 403 错误："无权限访问"

#### 测试 7: 公开读取验证
1. 上传成功后，复制图片 URL
2. 在浏览器中直接访问（无需登录）
3. ✅ 应该能够正常显示图片

---

## ✅ 修复检查清单

- [x] 自动创建 bucket 逻辑
- [x] 统一使用 `getPublicUrl` 方法
- [x] 改进错误处理
- [x] Storage RLS 策略说明文档
- [x] 支持可重复执行（幂等性）
- [x] 文件类型和大小验证
- [x] 管理员权限校验

---

## 📝 注意事项

1. **Bucket 创建**: 代码会自动创建，但首次创建可能需要几秒钟
2. **RLS 策略**: 如果通过 SQL 脚本不生效，请使用 Dashboard 配置
3. **Service Role Key**: 上传接口使用 Service Role Key，可以绕过 RLS 创建 bucket
4. **公开访问**: bucket 必须设置为 `public: true` 才能公开读取
5. **文件大小**: 限制为 5MB，可在代码中调整

---

**修复完成时间**: 2024  
**状态**: ✅ 已完成，待测试验证

