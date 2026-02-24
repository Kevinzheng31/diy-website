# 装机中心重构总结

## 重构目标

1. 装机中心所有数据必须来自数据库
2. 装机方案只能在后台创建和编辑
3. 前台不允许出现任何写死的配置或价格
4. UI 风格与 shadcn dashboard 一致

## 完成的改动

### 1. 数据库迁移

**文件：** `migrations/054_add_price_to_home_recommend_builds.sql`

- 添加 `price` 字段（NUMERIC(10, 2)）
- 添加 `subtitle` 字段（使用场景说明）

### 2. 后台 API 更新

**文件：**
- `app/api/admin/recommendations/route.ts`
- `app/api/admin/recommendations/[id]/route.ts`

**改动：**
- 新增 `price` 和 `subtitle` 字段支持
- 验证 `price` 为非负数

### 3. 前台 API 更新

**文件：** `app/api/home/recommend-builds/route.ts`

**改动：**
- 返回完整字段：`id, title, subtitle, description, cover_image, price, order_index, spec`
- 移除数量限制

### 4. 后台管理页面重构

**新文件：** `app/admin/(protected)/pc-builds/page.tsx`

**特点：**
- 使用 shadcn Table 组件展示方案列表
- 使用 shadcn Dialog 组件编辑方案
- 支持价格、使用场景、配置清单编辑
- 支持上下架控制

### 5. 前台装机中心重构

**修改的文件：**
- `app/build-center/layout.tsx` - shadcn 风格布局
- `app/build-center/recommended/page.tsx` - 从数据库获取数据
- `components/build-center/BuildCenterTabs.tsx` - shadcn 风格导航

**特点：**
- 使用 shadcn Card 组件
- 显示价格、配置摘要
- 从 `/api/home/recommend-builds` 获取数据

### 6. 前台详情页重构

**文件：** `app/builds/[id]/page.tsx`

**特点：**
- 从数据库获取方案详情
- 显示完整配置清单
- 支持加入购物车和立即购买
- 价格以数据库为唯一来源

### 7. 删除假数据

**删除的文件：**
- `data/recommendedBuilds.ts`

**修改的文件：**
- `app/builds/page.tsx` - 改为重定向到装机中心
- `app/recommend-builds/[id]/page.tsx` - 改为重定向到 `/builds/[id]`
- `components/BuildCartItem/index.tsx` - 使用 display 快照
- `app/cart/page.tsx` - 移除假数据引用

### 8. 首页组件更新

**文件：** `components/PCBuildRecommendations/index.tsx`

**改动：**
- 添加价格显示
- 更新链接指向 `/builds/[id]`
- 添加使用场景显示

### 9. 安装 shadcn 组件

**新增组件：**
- `components/ui/table.tsx`
- `components/ui/dialog.tsx`
- `components/ui/label.tsx`
- `components/ui/textarea.tsx`
- `components/ui/select.tsx`

## 验收标准

1. ✅ 删除数据库数据后，前台无任何装机方案显示
2. ✅ 后台新增方案后，前台自动展示
3. ✅ 修改价格无需改代码
4. ✅ 整个装机中心风格与 shadcn dashboard 统一

## 路由说明

| 路由 | 说明 |
|------|------|
| `/build-center` | 装机中心首页（重定向到推荐整机） |
| `/build-center/recommended` | 推荐整机列表 |
| `/build-center/custom` | 自定义装机（保留） |
| `/builds/[id]` | 方案详情页 |
| `/admin/pc-builds` | 后台方案管理 |

## 数据库表结构

```sql
home_recommend_builds (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT,                    -- 新增：使用场景
  description TEXT,
  cover_image TEXT,
  price NUMERIC(10, 2) DEFAULT 0,   -- 新增：价格
  order_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  spec JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
)
```

## 运行迁移

在 Supabase 控制台或本地执行：

```sql
-- 执行迁移文件
\i migrations/054_add_price_to_home_recommend_builds.sql
```
