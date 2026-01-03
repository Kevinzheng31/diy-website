# 权限系统实施自检清单

> **完成时间**: 2024  
> **目标**: 验证权限系统（profiles 表 + RLS）已正确实施

---

## ✅ 一、迁移脚本清单

### 已创建的迁移文件

1. **`migrations/007_create_profiles_table.sql`**
   - 创建 `profiles` 表
   - 创建自动创建 profile 的触发器

2. **`migrations/008_setup_profiles_rls.sql`**
   - 启用 `profiles` 表的 RLS
   - 创建用户和管理员访问策略

3. **`migrations/009_setup_products_rls.sql`**
   - 启用 `products` 表的 RLS
   - 创建公共读取和管理员管理策略

---

## ✅ 二、profiles 表结构

### 表定义（来自 `007_create_profiles_table.sql`）

```sql
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  admin BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 字段说明

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| `id` | UUID | PRIMARY KEY, REFERENCES auth.users(id) ON DELETE CASCADE | 关联 Supabase Auth 用户 ID |
| `email` | TEXT | 可空 | 用户邮箱（同步自 auth.users，方便查询） |
| `admin` | BOOLEAN | NOT NULL, DEFAULT false | 管理员标识 |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 创建时间 |

### 索引

- `idx_profiles_email` - 邮箱索引（用于快速查询）
- `idx_profiles_admin` - 管理员标识索引（用于权限检查）

### 触发器

- **`on_auth_user_created`**: 当新用户在 `auth.users` 表中创建时，自动在 `profiles` 表中插入一条记录
  - `id` = 新用户的 `auth.users.id`
  - `email` = 新用户的邮箱
  - `admin` = `false`（默认非管理员）

---

## ✅ 三、RLS 策略清单

### profiles 表 RLS 策略（来自 `008_setup_profiles_rls.sql`）

#### 1. **Users can view own profile**
- **操作**: SELECT
- **角色**: authenticated
- **条件**: `id = auth.uid()`
- **说明**: 用户只能查看自己的 profile

#### 2. **Users can update own profile**
- **操作**: UPDATE
- **角色**: authenticated
- **条件**: `id = auth.uid()`（USING 和 WITH CHECK）
- **说明**: 用户只能更新自己的 profile（注意：admin 字段应该通过数据库管理员或安全 API 更新）

#### 3. **Admins can view all profiles**
- **操作**: SELECT
- **角色**: authenticated
- **条件**: 
  ```sql
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.admin = true
  )
  ```
- **说明**: 管理员可以查看所有用户的 profile

### products 表 RLS 策略（来自 `009_setup_products_rls.sql`）

#### 1. **Public can view active products**
- **操作**: SELECT
- **角色**: anon, authenticated, public
- **条件**: `status = 'active'`
- **说明**: 匿名用户和普通用户只能查看状态为 'active' 的商品

#### 2. **Admins can view all products**
- **操作**: SELECT
- **角色**: authenticated
- **条件**: 
  ```sql
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.admin = true
  )
  ```
- **说明**: 管理员可以查看所有商品（包括 hidden/disabled 状态）

#### 3. **Admins can insert products**
- **操作**: INSERT
- **角色**: authenticated
- **条件**: 管理员检查（同上）
- **说明**: 只有管理员可以创建商品

#### 4. **Admins can update products**
- **操作**: UPDATE
- **角色**: authenticated
- **条件**: 管理员检查（USING 和 WITH CHECK）
- **说明**: 只有管理员可以更新商品

#### 5. **Admins can delete products**
- **操作**: DELETE
- **角色**: authenticated
- **条件**: 管理员检查（同上）
- **说明**: 只有管理员可以删除商品

---

## ✅ 四、管理员判断代码修改位置

### 代码位置

管理员判断逻辑已经在以下文件中正确实现：

1. **`app/admin/(protected)/layout.tsx`** (第 77-118 行)
   - 从 Supabase Auth 获取 session
   - 查询 `profiles` 表的 `admin` 字段
   - 使用 `profile.admin === true` 作为唯一判断标准

2. **`app/admin/(auth)/login/page.tsx`** (第 114-155 行)
   - 登录成功后查询 `profiles` 表
   - 使用 `profile.admin === true` 判断权限
   - 无权限则登出用户

### 代码逻辑验证

✅ **正确实现**:
- 使用 `supabase.auth.getSession()` 获取当前用户
- 使用 `supabase.from('profiles').select('admin').eq('id', userId).maybeSingle()` 查询权限
- 使用 `profile.admin === true` 作为唯一判断标准
- 未使用前端状态或硬编码判断

✅ **无需要修改的地方**: 代码逻辑已经符合要求

---

## ✅ 五、测试步骤

### 前置条件

1. 在 Supabase Dashboard 中执行所有迁移脚本（按顺序）:
   - `007_create_profiles_table.sql`
   - `008_setup_profiles_rls.sql`
   - `009_setup_products_rls.sql`

2. 确保 Supabase Auth 已启用

### 测试 1: 验证 profiles 表创建

**步骤**:
1. 在 Supabase Dashboard 中打开 SQL Editor
2. 执行查询:
   ```sql
   SELECT * FROM profiles LIMIT 5;
   ```
3. 查看表结构:
   ```sql
   SELECT column_name, data_type, is_nullable, column_default
   FROM information_schema.columns
   WHERE table_name = 'profiles';
   ```

**预期结果**:
- ✅ 表存在且可以查询
- ✅ 表结构包含 `id`, `email`, `admin`, `created_at` 字段
- ✅ `admin` 字段类型为 `boolean`，默认值为 `false`

### 测试 2: 验证触发器自动创建 profile

**步骤**:
1. 在 Supabase Dashboard 中创建一个新用户（Authentication → Users → Add User）
2. 或通过应用注册一个新用户
3. 查询 profiles 表:
   ```sql
   SELECT * FROM profiles ORDER BY created_at DESC LIMIT 1;
   ```

**预期结果**:
- ✅ 新用户的 profile 自动创建
- ✅ `id` 等于新用户的 `auth.users.id`
- ✅ `admin` 字段为 `false`
- ✅ `email` 字段等于新用户的邮箱

### 测试 3: 验证普通用户权限（profiles 表）

**准备**:
1. 使用普通用户账号登录应用（通过 Supabase Auth）
2. 获取该用户的 `auth.uid()`（可以在浏览器控制台查看 session）

**步骤**:
1. 在 Supabase Dashboard 中，切换到该用户的上下文（或使用 SQL 模拟）:
   ```sql
   -- 假设用户 ID 为 'user-uuid-here'
   SET request.jwt.claim.sub = 'user-uuid-here';
   SELECT * FROM profiles WHERE id = 'user-uuid-here';
   ```
2. 尝试查询其他用户的 profile:
   ```sql
   SELECT * FROM profiles WHERE id != 'user-uuid-here' LIMIT 1;
   ```

**预期结果**:
- ✅ 用户可以查询自己的 profile
- ❌ 用户无法查询其他用户的 profile（RLS 阻止）

### 测试 4: 验证管理员权限（profiles 表）

**准备**:
1. 创建一个管理员用户:
   ```sql
   -- 假设管理员用户 ID 为 'admin-uuid-here'
   UPDATE profiles SET admin = true WHERE id = 'admin-uuid-here';
   ```
2. 使用管理员账号登录应用

**步骤**:
1. 在应用的管理后台（`/admin`）访问
2. 在 Supabase Dashboard 中，切换到管理员用户的上下文:
   ```sql
   SET request.jwt.claim.sub = 'admin-uuid-here';
   SELECT * FROM profiles;
   ```

**预期结果**:
- ✅ 管理员可以访问 `/admin` 路由
- ✅ 管理员可以查询所有用户的 profile（RLS 允许）

### 测试 5: 验证普通用户权限（products 表）

**准备**:
1. 确保 `products` 表中有状态为 `'active'` 和 `'hidden'` 的商品
2. 使用普通用户账号登录（或匿名访问）

**步骤**:
1. 在前端访问商品列表页（`/products`）
2. 在 Supabase Dashboard 中，使用 SQL 模拟匿名用户:
   ```sql
   -- 模拟匿名用户
   SET role anon;
   SELECT id, name, status FROM products;
   ```

**预期结果**:
- ✅ 前端只显示 `status = 'active'` 的商品
- ✅ SQL 查询只返回 `status = 'active'` 的商品（RLS 阻止 hidden 商品）
- ❌ 无法看到 `status = 'hidden'` 的商品

### 测试 6: 验证管理员权限（products 表）

**准备**:
1. 使用管理员账号登录应用

**步骤**:
1. 在管理后台访问商品管理页（`/admin/products`）
2. 尝试创建、编辑、删除商品
3. 在 Supabase Dashboard 中，使用 SQL 模拟管理员用户:
   ```sql
   -- 假设管理员用户 ID 为 'admin-uuid-here'
   SET request.jwt.claim.sub = 'admin-uuid-here';
   SELECT id, name, status FROM products;  -- 应该看到所有商品
   INSERT INTO products (name, price_current, stock, status) VALUES ('Test Product', 99.99, 10, 'active');
   UPDATE products SET name = 'Updated Name' WHERE id = 'some-product-id';
   DELETE FROM products WHERE id = 'some-product-id';
   ```

**预期结果**:
- ✅ 管理员可以查看所有商品（包括 hidden）
- ✅ 管理员可以创建商品（INSERT 成功）
- ✅ 管理员可以更新商品（UPDATE 成功）
- ✅ 管理员可以删除商品（DELETE 成功）

### 测试 7: 验证普通用户无法管理商品

**准备**:
1. 使用普通用户账号登录应用

**步骤**:
1. 尝试直接访问 `/admin/products`（应该被重定向到 `/admin/login`）
2. 在 Supabase Dashboard 中，使用 SQL 模拟普通用户:
   ```sql
   -- 假设普通用户 ID 为 'user-uuid-here'
   SET request.jwt.claim.sub = 'user-uuid-here';
   INSERT INTO products (name, price_current, stock, status) VALUES ('Test Product', 99.99, 10, 'active');
   ```

**预期结果**:
- ❌ 前端无法访问管理后台（被重定向）
- ❌ SQL INSERT 被 RLS 阻止（返回权限错误）

### 测试 8: 验证管理员判断逻辑（代码层面）

**步骤**:
1. 使用普通用户登录，访问 `/admin/login`
2. 输入管理员邮箱和密码登录
3. 检查浏览器控制台日志
4. 使用管理员账号登录，访问 `/admin`
5. 检查浏览器控制台日志

**预期结果**:
- ✅ 普通用户登录时，控制台显示 `Admin permission denied`
- ✅ 普通用户被重定向或显示"您没有访问后台管理系统的权限"
- ✅ 管理员登录时，控制台显示 `Admin permission granted`
- ✅ 管理员成功访问 `/admin` 路由

---

## ⚠️ 注意事项

### 1. 迁移脚本执行顺序

**必须按顺序执行**:
1. `007_create_profiles_table.sql`（必须先创建表）
2. `008_setup_profiles_rls.sql`（然后设置 RLS）
3. `009_setup_products_rls.sql`（最后设置 products RLS）

### 2. 创建第一个管理员

**方法 1: 通过 SQL（推荐）**
```sql
-- 1. 创建用户（在 Supabase Dashboard 的 Authentication 中）
-- 2. 获取用户 ID
-- 3. 设置为管理员
UPDATE profiles SET admin = true WHERE id = 'user-uuid-here';
```

**方法 2: 通过 Supabase Dashboard**
1. 在 Authentication → Users 中创建用户
2. 在 Table Editor 中找到 `profiles` 表
3. 找到该用户的记录，将 `admin` 字段改为 `true`

### 3. RLS 策略验证

如果测试时遇到权限错误，检查：
1. RLS 是否已启用: `SELECT tablename, rowsecurity FROM pg_tables WHERE tablename IN ('profiles', 'products');`
2. 策略是否存在: `SELECT * FROM pg_policies WHERE tablename IN ('profiles', 'products');`
3. 用户是否有正确的 session: 在代码中检查 `supabase.auth.getSession()`

### 4. 触发器验证

如果新用户注册后没有自动创建 profile，检查：
1. 触发器是否存在: `SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';`
2. 函数是否存在: `SELECT * FROM pg_proc WHERE proname = 'handle_new_user';`

---

## 📝 测试结果记录

请在完成测试后记录结果：

- [ ] 测试 1: profiles 表创建 ✅/❌
- [ ] 测试 2: 触发器自动创建 profile ✅/❌
- [ ] 测试 3: 普通用户权限（profiles） ✅/❌
- [ ] 测试 4: 管理员权限（profiles） ✅/❌
- [ ] 测试 5: 普通用户权限（products） ✅/❌
- [ ] 测试 6: 管理员权限（products） ✅/❌
- [ ] 测试 7: 普通用户无法管理商品 ✅/❌
- [ ] 测试 8: 管理员判断逻辑（代码） ✅/❌

**测试日期**: _______________  
**测试人员**: _______________  
**备注**: _______________

