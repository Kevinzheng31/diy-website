# 装机推荐管理模块实现总结

> **实现日期**: 2024  
> **模块**: 首页装机推荐管理系统

---

## 📋 新增/修改的文件列表

### 数据库迁移脚本
- ✅ `migrations/031_create_home_recommend_builds_table.sql` (新建)

### API 路由
- ✅ `app/api/admin/recommendations/route.ts` (新建)
  - GET: 获取所有推荐列表
  - POST: 创建新推荐

- ✅ `app/api/admin/recommendations/[id]/route.ts` (新建)
  - PUT: 更新推荐
  - DELETE: 软删除推荐（is_active=false）

### 前端页面
- ✅ `app/admin/(protected)/home/build-recommendations/page.tsx` (修改)
  - 从占位页面改为完整管理功能

---

## 🎯 简要设计说明

### 数据库设计

**表名**: `home_recommend_builds`

**字段**:
- `id` (UUID, PRIMARY KEY) - 主键
- `title` (TEXT, NOT NULL) - 推荐标题
- `description` (TEXT, NULL) - 简短说明
- `cover_image` (TEXT, NULL) - 展示图片URL
- `order_index` (INTEGER, DEFAULT 0) - 排序索引
- `is_active` (BOOLEAN, DEFAULT true) - 是否启用
- `created_at` (TIMESTAMP) - 创建时间
- `updated_at` (TIMESTAMP) - 更新时间（自动更新）

**索引**:
- `order_index` - 用于排序
- `is_active` - 用于过滤
- `created_at` - 用于排序

### API 设计

#### GET /api/admin/recommendations
- **功能**: 获取所有推荐列表
- **权限**: 管理员
- **返回**: 按 `order_index` 排序的推荐列表

#### POST /api/admin/recommendations
- **功能**: 创建新推荐
- **权限**: 管理员
- **校验**:
  - `title` 必填
  - `order_index` 必须为整数
- **自动处理**: 如果未指定 `order_index`，自动设置为最大值 + 1

#### PUT /api/admin/recommendations/[id]
- **功能**: 更新推荐
- **权限**: 管理员
- **校验**: 同创建接口

#### DELETE /api/admin/recommendations/[id]
- **功能**: 软删除推荐
- **权限**: 管理员
- **实现**: 只设置 `is_active = false`，不物理删除记录

### 前端功能

1. **列表展示**
   - 显示所有字段（排序、封面、标题、描述、状态）
   - 按 `order_index` 排序
   - 显示启用/停用状态标签
   - 空状态提示

2. **新建/编辑表单**
   - 使用统一的 `FormField`、`FormInput`、`FormTextarea` 组件
   - 表单验证（标题必填、排序索引为整数）
   - 图片上传功能（支持 URL 输入或文件上传）
   - 图片预览

3. **删除功能**
   - 二次确认 Modal
   - 软删除（is_active=false）

4. **UI 风格**
   - 与后台管理面板完全一致
   - 支持深色/浅色模式
   - 统一的错误提示和加载状态

---

## 📄 数据库迁移脚本内容

```sql
-- 创建表
CREATE TABLE IF NOT EXISTS home_recommend_builds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  cover_image TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_home_recommend_builds_order_index ON home_recommend_builds(order_index);
CREATE INDEX IF NOT EXISTS idx_home_recommend_builds_active ON home_recommend_builds(is_active);
CREATE INDEX IF NOT EXISTS idx_home_recommend_builds_created_at ON home_recommend_builds(created_at DESC);

-- 自动更新 updated_at 的触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_home_recommend_builds_updated_at
  BEFORE UPDATE ON home_recommend_builds
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

**特性**:
- ✅ 幂等性：使用 `IF NOT EXISTS`，可重复执行
- ✅ 不破坏现有数据
- ✅ 自动更新时间戳

---

## 🧪 如何在本地测试这一功能

### 第一步：执行数据库迁移

1. 打开 Supabase Dashboard
2. 进入 SQL Editor
3. 复制 `migrations/031_create_home_recommend_builds_table.sql` 的内容
4. 执行脚本
5. 确认表已创建（在 Table Editor 中查看 `home_recommend_builds` 表）

### 第二步：启动开发服务器

```bash
npm run dev
# 或
yarn dev
```

### 第三步：访问管理页面

1. 登录管理员账号
   - 访问 `/admin/login`
   - 使用管理员账号登录

2. 进入装机推荐管理页面
   - 访问 `/admin/home/build-recommendations`
   - 或从后台首页导航进入

### 第四步：测试功能

#### 测试 1: 列表展示
- ✅ 页面应显示"暂无推荐数据"（初始状态）
- ✅ 加载状态正常显示

#### 测试 2: 新建推荐
1. 点击"新建推荐"按钮
2. 填写表单：
   - 标题：`入门级办公配置`（必填）
   - 描述：`适合日常办公、学习使用`（可选）
   - 封面图片：上传图片或输入 URL（可选）
   - 排序索引：`1`（整数）
   - 状态：`启用`
3. 点击"创建"
4. ✅ 应显示"创建成功"
5. ✅ 列表应显示新创建的推荐

#### 测试 3: 编辑推荐
1. 在列表中找到刚创建的推荐
2. 点击"编辑"按钮
3. 修改标题为 `游戏配置推荐`
4. 点击"更新"
5. ✅ 应显示"更新成功"
6. ✅ 列表中的标题应已更新

#### 测试 4: 删除推荐
1. 点击"删除"按钮
2. ✅ 应弹出确认 Modal
3. 点击"确认删除"
4. ✅ 应显示"删除成功（已软删除）"
5. ✅ 列表中的状态应变为"停用"（而不是消失）

#### 测试 5: 表单验证
1. 点击"新建推荐"
2. 不填写标题，直接点击"创建"
3. ✅ 应显示错误提示："标题为必填项"
4. 填写标题，但排序索引输入 `1.5`
5. ✅ 应显示错误提示："排序索引必须为整数"

#### 测试 6: 图片上传
1. 点击"上传图片"按钮
2. 选择一张图片文件
3. ✅ 应显示"上传中..."
4. ✅ 上传成功后，图片 URL 应自动填入
5. ✅ 应显示图片预览

#### 测试 7: 排序功能
1. 创建多个推荐，设置不同的 `order_index`
2. ✅ 列表应按 `order_index` 升序排列

#### 测试 8: 权限验证
1. 使用非管理员账号登录
2. 尝试访问 `/api/admin/recommendations`
3. ✅ 应返回 403 错误："无权限访问"

---

## 🔮 未来扩展预留（已注释说明）

在代码中已明确标注未来扩展方向：

1. **绑定多个商品**
   - 字段：`product_ids JSONB[]`
   - 功能：支持绑定 CPU、显卡、主板等多个商品

2. **推荐配置总价**
   - 字段：`total_price NUMERIC(10, 2)`
   - 功能：自动计算或手动设置推荐配置总价

3. **点击量统计**
   - 字段：`click_count INTEGER DEFAULT 0`
   - 功能：统计推荐配置的点击量

4. **推荐分类**
   - 字段：`category TEXT`
   - 功能：分类管理（办公、游戏、设计等）

5. **一键生成配置页面**
   - 功能：根据绑定的商品自动生成配置详情页面

---

## ✅ 实现检查清单

- [x] 数据库表创建（幂等）
- [x] API 路由实现（4个接口）
- [x] 管理员权限校验
- [x] 表单验证（标题必填、排序索引为整数）
- [x] 列表展示（排序、状态标签）
- [x] 新建/编辑功能
- [x] 删除功能（软删除 + 二次确认）
- [x] 图片上传功能
- [x] UI 风格统一（与后台管理面板一致）
- [x] 错误处理完善
- [x] Loading 和 Empty 状态
- [x] 未来扩展预留注释

---

## 📝 注意事项

1. **软删除**: 删除操作只设置 `is_active = false`，不会物理删除数据
2. **排序索引**: 数字越小越靠前，如果未指定会自动设置为最大值 + 1
3. **图片上传**: 使用 `build-images` bucket，需要确保该 bucket 已创建
4. **权限校验**: 所有 API 都需要管理员权限，使用 `verifyAdminUser` 函数
5. **表单验证**: 前端和后端都有验证，确保数据完整性

---

**实现完成时间**: 2024  
**状态**: ✅ 已完成，待测试验证

