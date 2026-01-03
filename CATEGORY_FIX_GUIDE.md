# 商品分类显示问题排查和修复指南

## 问题描述
数据库 `products.category_id` 正常，但商品列表页仍显示「未分类」。

## 已完成的修复

### 1. ✅ 修复 API 查询语法
**文件**: `app/api/products/route.ts`

将查询语法从 `categories: categories!fk_products_category` 改为：
```typescript
select(`
  *,
  category:categories!category_id (
    id,
    name,
    slug
  )
`)
```

**说明**:
- 使用 `category:categories!category_id` 语法进行 LEFT JOIN
- `category_id` 是 products 表中的外键列名
- 返回单个对象（`category`）而不是数组（`categories`）

### 2. ✅ 更新数据处理逻辑
**文件**: `app/api/products/route.ts`

修改了数据处理代码，适配新的 `category` 对象格式：
- 检查 `product.category` 是否为对象且包含 `name` 属性
- 将 `category` 对象转换为字符串（`category.name`）
- 添加了详细的警告日志

### 3. ✅ 添加详细调试日志
**文件**: `app/api/products/route.ts` 和 `app/products/page.tsx`

添加了以下调试日志：
- 📥 原始查询结果（前3条）
- 🔍 第一条商品的 category 字段类型和值
- 📊 分类统计（有分类/未分类数量）
- 📋 前3个商品的分类信息
- 📤 处理后的数据（前2条）
- 📦 完整响应 JSON（前2条）

### 4. ✅ 创建 RLS 策略检查 SQL
**文件**: `migrations/006_check_categories_rls.sql`

创建了 SQL 脚本用于检查和修复 categories 表的 RLS 策略。

## 排查步骤

### 步骤 1: 检查 API 返回数据
1. 启动开发服务器: `npm run dev`
2. 访问: `http://localhost:3000/api/products`
3. 查看浏览器控制台或服务器日志，检查：
   - 原始查询结果中是否包含 `category` 对象
   - `category` 字段的类型和值
   - 分类统计信息

### 步骤 2: 检查 RLS 策略
1. 登录 Supabase 控制台
2. 进入 SQL Editor
3. 执行 `migrations/006_check_categories_rls.sql` 中的 SQL
4. 确认 categories 表有允许 SELECT 的 RLS 策略

**必需的 RLS 策略**:
```sql
CREATE POLICY "允许匿名用户读取 categories"
  ON categories
  FOR SELECT
  TO anon, authenticated, public
  USING (true);
```

### 步骤 3: 检查前端数据转换
1. 打开浏览器开发者工具
2. 访问商品列表页: `http://localhost:3000/products`
3. 查看控制台日志：
   - API 返回的原始数据
   - 转换后的数据
   - 确认 `category` 字段是否正确

### 步骤 4: 验证数据库数据
在 Supabase SQL Editor 中执行：
```sql
-- 检查 products 表的 category_id 是否有值
SELECT 
  id, 
  name, 
  category_id,
  (SELECT name FROM categories WHERE id = products.category_id) as category_name
FROM products
LIMIT 10;

-- 检查 categories 表数据
SELECT id, name, slug FROM categories;
```

### 步骤 5: 如果问题仍然存在

#### 5.1 检查查询语法
确认 Supabase 是否正确识别外键关系。如果 `!category_id` 不工作，可以尝试使用外键约束名称：
```sql
-- 查看外键约束名称
SELECT
  tc.constraint_name, 
  tc.table_name, 
  kcu.column_name, 
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name = 'products'
  AND kcu.column_name = 'category_id';
```

如果外键约束名称是 `products_category_id_fkey`，可以尝试：
```typescript
category:categories!products_category_id_fkey (
  id,
  name,
  slug
)
```

#### 5.2 检查 Vercel 部署
如果使用 Vercel，确保：
1. 代码已提交到 Git
2. Vercel 已拉取最新代码
3. 重新部署以清除缓存

#### 5.3 手动测试查询
在 Supabase SQL Editor 中测试 JOIN 查询：
```sql
SELECT 
  p.*,
  json_build_object(
    'id', c.id,
    'name', c.name,
    'slug', c.slug
  ) as category
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
LIMIT 5;
```

## 预期结果

修复后，API 返回的每条商品记录应包含：
```json
{
  "id": "...",
  "name": "商品名称",
  "category_id": "uuid",
  "category": "分类名称",  // 字符串，不再是对象
  "category_slug": "slug",
  ...
}
```

控制台应显示：
- ✅ 查询成功，商品数量: X
- 📊 分类统计 - 有分类: X, 未分类: 0（如果所有商品都有分类）
- 📋 前3个商品的分类信息显示正确的分类名称

## 相关文件
- `app/api/products/route.ts` - API 路由
- `app/products/page.tsx` - 商品列表页
- `types/product.ts` - 类型定义和 transformProduct 函数
- `migrations/006_check_categories_rls.sql` - RLS 策略检查 SQL

