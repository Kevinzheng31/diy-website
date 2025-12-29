# Supabase 连接设置说明

## 📁 已创建/修改的文件

1. **`.env.local`** (需要手动创建)
   - 包含 Supabase URL 和 Anon Key
   - ⚠️ 此文件不会被提交到 Git（已在 .gitignore 中）

2. **`lib/supabaseClient.ts`**
   - 客户端 Supabase 客户端（用于 Client Components）
   - 支持会话持久化和自动刷新 token

3. **`lib/supabaseServer.ts`**
   - 服务端 Supabase 客户端（用于 API 路由和 Server Components）
   - 不使用会话持久化

4. **`app/api/products/route.ts`**
   - API 路由示例：从 Supabase 读取 products 表
   - 访问路径：`GET /api/products`

5. **`app/test-products/page.tsx`**
   - 前端测试页面：直接调用 Supabase 读取数据
   - 访问路径：`/test-products`

6. **`package.json`**
   - 已添加 `@supabase/supabase-js` 依赖

## 🚀 执行逻辑

### 1. 环境变量加载流程
```
.env.local → process.env → Supabase 客户端
```

### 2. 客户端调用流程（前端页面）
```
用户访问 /test-products 
  → 使用 supabaseClient.ts 
  → 从 Supabase 查询 products 表
  → 显示数据
```

### 3. 服务端调用流程（API 路由）
```
请求 /api/products 
  → 使用 supabaseServer.ts 
  → 从 Supabase 查询 products 表
  → 返回 JSON 响应
```

## 📝 设置步骤

### 第一步：创建 `.env.local` 文件

在项目根目录创建 `.env.local` 文件，内容如下：

```env
# Supabase 配置
# 这些是 publishable 的密钥，可以安全使用在前端环境中

NEXT_PUBLIC_SUPABASE_URL=https://aqggmgkdldkswfspzowg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_dh4qsrvAQhPN34mf0wyOLA_X4RR8z0l
```

### 第二步：安装依赖

```bash
npm install
```

这会安装 `@supabase/supabase-js` 包。

### 第三步：在 Supabase 中创建 products 表

1. 登录 Supabase 控制台
2. 进入 SQL Editor
3. 执行以下 SQL 创建表：

```sql
-- 创建 products 表
CREATE TABLE products (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  image TEXT,
  images TEXT[],
  original_price DECIMAL(10, 2),
  current_price DECIMAL(10, 2),
  rating DECIMAL(3, 2) DEFAULT 0,
  reviews INTEGER DEFAULT 0,
  stock INTEGER DEFAULT 0,
  badge TEXT,
  description TEXT,
  features TEXT[],
  specs JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 启用 RLS（Row Level Security）
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- 创建允许匿名读取的策略（仅用于测试）
CREATE POLICY "允许匿名用户读取 products"
  ON products
  FOR SELECT
  TO anon
  USING (true);

-- 插入测试数据
INSERT INTO products (name, brand, category, image, original_price, current_price, rating, reviews, stock)
VALUES 
  ('测试产品 1', '测试品牌', 'CPU', 'https://via.placeholder.com/300', 999.99, 799.99, 4.5, 100, 50),
  ('测试产品 2', '测试品牌', 'GPU', 'https://via.placeholder.com/300', 1999.99, 1499.99, 4.8, 200, 30);
```

## 🧪 测试步骤

### 测试 1：API 路由测试

1. 启动开发服务器：
   ```bash
   npm run dev
   ```

2. 访问 API 端点：
   ```
   http://localhost:3000/api/products
   ```

3. 预期结果：
   - 如果表存在且有数据：返回 JSON 格式的产品列表
   - 如果表不存在：返回 500 错误，提示表不存在
   - 如果表存在但无数据：返回空数组

### 测试 2：前端页面测试

1. 访问测试页面：
   ```
   http://localhost:3000/test-products
   ```

2. 预期结果：
   - 如果连接成功：显示产品列表
   - 如果连接失败：显示错误信息
   - 如果表为空：显示提示信息

### 测试 3：检查环境变量

在浏览器控制台或 Node.js 中检查环境变量是否正确加载：

```javascript
// 在浏览器控制台（仅限开发环境）
console.log(process.env.NEXT_PUBLIC_SUPABASE_URL)
console.log(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
```

## ⚠️ 注意事项

1. **不要提交 `.env.local` 到 Git**
   - 此文件已自动被 `.gitignore` 忽略

2. **RLS 策略**
   - 当前示例策略允许匿名用户读取（仅用于测试）
   - 生产环境需要更严格的 RLS 策略

3. **环境变量命名**
   - 使用 `NEXT_PUBLIC_` 前缀的变量会在客户端和服务端都可用
   - 不使用前缀的变量仅在服务端可用

4. **客户端 vs 服务端**
   - `supabaseClient.ts`：用于 Client Components（'use client'）
   - `supabaseServer.ts`：用于 API 路由和 Server Components

## 🔒 安全建议

1. **RLS 策略**：确保为每个表配置适当的 RLS 策略
2. **Anon Key**：虽然可以暴露在前端，但仍需通过 RLS 保护数据
3. **Service Role Key**：永远不要在前端使用，仅在服务端使用

## 📚 下一步

1. 根据实际需求调整 products 表结构
2. 配置更严格的 RLS 策略
3. 实现用户认证（如果需要）
4. 迁移现有数据到 Supabase

