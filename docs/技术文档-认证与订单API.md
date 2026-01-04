# DIY 电脑电商网站 - 认证与订单 API 技术文档

## 文档说明

本文档详细梳理了项目的认证系统、会话管理和订单相关 API 的实现，重点关注本地开发环境和 Vercel 生产环境的差异，以及可能导致生产环境 401 错误的问题点。

---

## 一、项目结构概览

### 1.1 核心认证与 API 相关文件

#### Supabase 客户端初始化

- **`lib/supabaseClient.ts`**（客户端，浏览器端使用）
  - 作用：创建前端 Supabase 客户端实例
  - 配置：`persistSession: true, autoRefreshToken: true`
  - 存储方式：Supabase SDK 默认使用 localStorage 存储 session（包括 access_token 和 refresh_token）
  - 环境变量：`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

- **`lib/supabaseServer.ts`**（服务端，API 路由使用）
  - 作用：创建服务端 Supabase 客户端实例
  - 配置：`persistSession: false, autoRefreshToken: false`
  - 注意：此文件创建的服务端客户端**不使用 auth**，主要用于不需要认证的查询操作
  - 环境变量：`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

#### 认证状态管理

- **`store/authStore.tsx`**
  - 作用：前端认证状态管理（React Context）
  - 核心功能：
    - `register()`: 调用 `supabase.auth.signUp()` 注册用户
    - `login()`: 调用 `supabase.auth.signInWithPassword()` 登录
    - `logout()`: 调用 `supabase.auth.signOut()` 登出
    - `currentUser`: 当前登录用户状态（通过 `supabase.auth.getSession()` 获取）
  - Session 存储：依赖 Supabase SDK 的 localStorage 存储
  - 监听：使用 `supabase.auth.onAuthStateChange()` 监听认证状态变化

#### API 路由

- **`app/api/orders/route.ts`**（订单 API，重点）
  - 路径：`POST /api/orders`
  - 认证方式：**Bearer Token**（从请求头 `Authorization: Bearer <token>` 获取）
  - 实现细节：
    1. 从请求头提取 `access_token`
    2. 创建新的 Supabase 客户端实例（**不使用** `lib/supabaseServer.ts`）
    3. 使用 `supabase.auth.setSession({ access_token, refresh_token: '' })` 恢复会话
    4. 调用 `supabase.auth.getUser()` 获取用户信息
    5. 将订单写入数据库（`orders` 和 `order_items` 表）

- **`app/api/products/route.ts`**（产品列表 API）
  - 路径：`GET /api/products`
  - 认证：**无需认证**（公开接口）
  - 实现：使用 `supabaseServer` 从数据库查询产品数据

#### Middleware

- **`middleware.ts`**
  - 作用：Next.js 中间件，在所有路由请求前执行
  - 实现：
    - 使用 `@supabase/auth-helpers-nextjs` 的 `createMiddlewareClient`
    - 调用 `supabase.auth.getSession()` 刷新 session
  - 注意：**session 结果未被使用**，仅用于刷新 cookie（如果使用 cookie 模式）

#### 前端页面与组件

- **`app/login/page.tsx`**: 登录页面，调用 `authStore.login()`
- **`app/register/page.tsx`**: 注册页面，调用 `authStore.register()`
- **`app/checkout/page.tsx`**: 结算页面，**当前使用本地 `orderStore.createOrder()`，未调用 `/api/orders`**
- **`app/layout.tsx`**: 根布局，提供 `AuthProvider`、`OrderProvider` 等 Context

#### 订单状态管理（前端本地）

- **`store/orderStore.tsx`**
  - 作用：前端订单状态管理（React Context）
  - 存储：使用 **localStorage** 存储订单数据（键名：`diy_orders`）
  - **关键发现**：`createOrder()` 函数在 localStorage 中创建订单，**不调用后端 API**
  - 说明：项目正在从本地存储迁移到后端 API，但目前前端代码仍使用本地存储

---

## 二、Supabase 认证与会话实现

### 2.1 注册流程

**代码位置**：`store/authStore.tsx` 的 `register()` 函数（第 94-173 行）

**实现步骤**：
1. 前端调用 `supabase.auth.signUp({ email, password })`
2. Supabase SDK 自动将 session 保存到 **localStorage**（键名：`sb-<project-ref>-auth-token`）
3. 如果注册成功且无需邮箱确认，用户自动登录，`onAuthStateChange` 事件触发
4. `AuthProvider` 监听到变化，更新 `currentUser` 状态

**Session 存储位置**：
- 存储介质：**浏览器 localStorage**
- 存储内容：access_token、refresh_token、user 信息等（JSON 格式）

### 2.2 登录流程

**代码位置**：`store/authStore.tsx` 的 `login()` 函数（第 176-218 行）

**实现步骤**：
1. 前端调用 `supabase.auth.signInWithPassword({ email, password })`
2. Supabase SDK 自动将 session 保存到 **localStorage**
3. `onAuthStateChange` 事件触发，`AuthProvider` 更新 `currentUser` 状态

**Session 存储位置**：
- 存储介质：**浏览器 localStorage**
- 存储内容：access_token、refresh_token、user 信息等

### 2.3 获取当前用户 / Session

**代码位置**：`store/authStore.tsx` 的 `useEffect`（第 46-91 行）

**实现步骤**：
1. 组件挂载时，调用 `supabase.auth.getSession()` 从 localStorage 读取 session
2. 设置 `onAuthStateChange` 监听器，监听登录/登出事件
3. Session 变化时，更新 `currentUser` 状态

**Session 获取方式**：
- 前端：通过 `supabase.auth.getSession()` 从 localStorage 读取
- 服务端 API：**无法直接读取 localStorage**（因为 API 运行在 Node.js 环境）

### 2.4 Session / Token 存储和使用总结

| 环境 | 存储位置 | 存储方式 | 获取方式 |
|------|---------|---------|---------|
| 前端（浏览器） | localStorage | Supabase SDK 自动管理 | `supabase.auth.getSession()` |
| 服务端 API | 无法直接访问 | 需要通过请求传递 | 从请求头 `Authorization: Bearer <token>` 读取 |

**关键发现**：
- ❌ **前端代码中没有任何地方手动将 token 保存到 cookie**
- ✅ Session 仅存储在 localStorage 中
- ⚠️ **生产环境中，localStorage 和 cookie 的域名/路径限制可能不同**

### 2.5 环境差异检查

**代码检查结果**：
- `lib/supabaseClient.ts`：无环境变量分支逻辑（第 19-24 行）
- `lib/supabaseServer.ts`：无环境变量分支逻辑（第 19-24 行）
- `store/authStore.tsx`：无环境变量分支逻辑
- **结论**：代码中**没有根据 `NODE_ENV` 或环境变量区分开发/生产环境的逻辑**

---

## 三、API 认证逻辑

### 3.1 订单 API 认证实现（`/api/orders`）

**文件位置**：`app/api/orders/route.ts`

#### 请求路径和方法
- **路径**：`/api/orders`
- **方法**：`POST`
- **Content-Type**：`application/json`

#### 当前认证实现

**步骤 1：从请求头获取 Token**（第 44-52 行）
```typescript
const authHeader = request.headers.get('authorization')
const token = authHeader?.replace('Bearer ', '')

if (!token) {
  return NextResponse.json(
    { success: false, message: '缺少认证 token' },
    { status: 401 }
  )
}
```
- ✅ **正确方式**：从 `Authorization: Bearer <token>` 请求头获取 token

**步骤 2：创建 Supabase 客户端并设置 Session**（第 55-73 行）
```typescript
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
})

const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
  access_token: token,
  refresh_token: '', // 仅使用 access_token
})
```
- ⚠️ **问题点 1**：API 路由中创建了新的 Supabase 客户端实例，而不是使用 `lib/supabaseServer.ts`
- ⚠️ **问题点 2**：`refresh_token` 被设置为空字符串，可能导致 token 过期后无法刷新

**步骤 3：获取用户信息**（第 76-86 行）
```typescript
const { data: { user }, error: userError } = await supabase.auth.getUser()

if (userError || !user) {
  return NextResponse.json(
    { success: false, message: '无法获取用户信息' },
    { status: 401 }
  )
}
```
- ✅ 使用 `getUser()` 验证 token 有效性

**步骤 4：创建订单**（第 138-210 行）
- 使用验证后的 `userId` 创建订单记录

#### 认证流程总结

```
前端请求
  ↓
[Authorization: Bearer <token>]  ← 前端需要从这里传递 token
  ↓
API 路由提取 token
  ↓
创建 Supabase 客户端 + setSession({ access_token: token })
  ↓
getUser() 验证用户身份
  ↓
创建订单（使用 userId）
```

### 3.2 其他 API 路由认证情况

| API 路径 | 方法 | 是否需要认证 | 认证方式 | 说明 |
|---------|------|------------|---------|------|
| `/api/orders` | POST | ✅ 是 | Bearer Token | 从 Authorization header 获取 |
| `/api/products` | GET | ❌ 否 | - | 公开接口，无需认证 |

### 3.3 前端调用 API 的现状

**关键发现**：
- ❌ **`app/checkout/page.tsx` 中没有调用 `/api/orders` API**
- ✅ 前端使用 `orderStore.createOrder()` 在 localStorage 中创建订单
- 📝 根据 `README.md`，项目正在从本地存储迁移到 API，但目前前端代码尚未完成迁移

**如果前端要调用 API，应该这样实现**（参考 `README.md` 第 88-114 行）：
```typescript
// 获取当前 session
const { data } = await supabase.auth.getSession();

// 发送请求时携带 token
const response = await fetch('/api/orders', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.session.access_token}`  // 从 session 获取 token
  },
  body: JSON.stringify({ items: [...] })
});
```

---

## 四、开发环境 vs 生产环境差异

### 4.1 环境变量配置

**需要的环境变量**：
- `NEXT_PUBLIC_SUPABASE_URL`：Supabase 项目 URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`：Supabase 匿名密钥（公开）
- `SUPABASE_SERVICE_ROLE_KEY`：**未在代码中使用**（如果有，应仅在服务端使用，且不暴露给客户端）

**环境变量使用位置**：
- `lib/supabaseClient.ts`：使用 `NEXT_PUBLIC_*` 环境变量（第 6-7 行）
- `lib/supabaseServer.ts`：使用 `NEXT_PUBLIC_*` 环境变量（第 5-6 行）
- `app/api/orders/route.ts`：使用 `NEXT_PUBLIC_*` 环境变量（第 9-10 行）

**关键问题**：
- ⚠️ **开发环境和生产环境应使用不同的 Supabase 项目或至少不同的 key**
- ⚠️ **代码中未发现环境变量分支逻辑，需要确保 Vercel 环境变量已正确配置**

### 4.2 Middleware 行为差异

**代码位置**：`middleware.ts`

**实现**：
```typescript
const supabase = createMiddlewareClient({ req, res })
await supabase.auth.getSession()
```

**潜在问题**：
- `@supabase/auth-helpers-nextjs` 的 `createMiddlewareClient` 在开发和生产环境的行为可能不同
- 如果使用 cookie 模式，middleware 会读取和设置 cookie；如果使用 token 模式，middleware 的行为可能不明确
- ⚠️ **当前代码中 middleware 只调用 `getSession()` 但未使用结果，可能是遗留代码或用于刷新 session**

### 4.3 Cookie 配置（如果使用 Cookie 模式）

**代码检查结果**：
- ❌ **前端代码中没有手动设置 cookie 的逻辑**
- ❌ **API 路由中没有读取 cookie 的逻辑**
- ✅ **当前认证完全依赖 localStorage（前端）和 Bearer Token（API）**

**如果未来使用 Cookie 模式，需要注意**：
- `domain`：生产环境可能需要设置为 `.yourdomain.com`（跨子域名）
- `sameSite`：生产环境应设置为 `lax` 或 `strict`（避免 CSRF）
- `secure`：生产环境（HTTPS）应设置为 `true`

### 4.4 可能导致生产环境 401 的风险点

| 风险点 | 描述 | 影响 |
|--------|------|------|
| **1. 前端未传递 Token** | 如果前端调用 API 时忘记在请求头中携带 `Authorization: Bearer <token>` | ❌ 401 错误 |
| **2. Token 过期** | access_token 过期且未刷新 | ❌ 401 错误 |
| **3. 环境变量配置错误** | Vercel 中 `NEXT_PUBLIC_SUPABASE_URL` 或 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 配置错误 | ❌ 401 或 500 错误 |
| **4. CORS 问题** | 生产环境域名与 Supabase 配置的允许域名不匹配 | ❌ 请求被阻止 |
| **5. localStorage 跨域问题** | 如果使用多域名或子域名，localStorage 无法共享 | ⚠️ Session 丢失 |
| **6. Middleware 干扰** | middleware 中的 `getSession()` 可能在生产环境行为不同 | ⚠️ 未明确影响 |

---

## 五、订单 API 认证流程

### 5.1 理想流程（当前 API 设计）

**前端发起请求**：
```typescript
// 1. 获取当前 session
const { data: { session } } = await supabase.auth.getSession();

// 2. 如果没有 session，提示用户登录
if (!session) {
  // 跳转到登录页
  return;
}

// 3. 调用 API，携带 token
const response = await fetch('/api/orders', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${session.access_token}`  // ← 关键：从 session 获取 token
  },
  body: JSON.stringify({
    items: [
      { product_id: "product-1", quantity: 2, price_each: 99.99 },
      // ...
    ]
  })
});

const result = await response.json();
```

**后端处理请求**（`app/api/orders/route.ts`）：

1. **提取 Token**（第 44-52 行）
   ```typescript
   const authHeader = request.headers.get('authorization')
   const token = authHeader?.replace('Bearer ', '')
   ```
   - 从请求头 `Authorization` 中提取 token

2. **验证 Token 并获取用户**（第 55-86 行）
   ```typescript
   const supabase = createClient(supabaseUrl, supabaseAnonKey, {
     auth: { persistSession: false, autoRefreshToken: false }
   })
   
   await supabase.auth.setSession({ access_token: token, refresh_token: '' })
   const { data: { user } } = await supabase.auth.getUser()
   ```
   - 使用 `setSession` 恢复会话
   - 使用 `getUser()` 验证用户身份

3. **创建订单**（第 138-210 行）
   ```typescript
   await supabase.from('orders').insert({ user_id: userId, ... })
   await supabase.from('order_items').insert([...])
   ```
   - 将订单数据写入数据库

### 5.2 当前实际流程（前端代码现状）

**实际前端代码**（`app/checkout/page.tsx` 第 319-335 行）：
```typescript
// 创建订单（包含所有金额字段）
const orderId = createOrder(  // ← 调用本地 store，不是 API
  userId,
  orderItems,
  grandTotal,
  shippingInfo,
  amounts
)
```

**关键发现**：
- ❌ **前端未调用 `/api/orders` API**
- ✅ 订单存储在 localStorage（通过 `orderStore.createOrder()`）
- 📝 **项目正在迁移中，API 已实现但前端尚未使用**

### 5.3 认证相关的关键代码片段

#### 片段 1：前端获取 Token（理想实现）
```typescript
// store/authStore.tsx 或调用 API 的地方
const { data: { session } } = await supabase.auth.getSession()
const accessToken = session?.access_token
```

#### 片段 2：API 路由验证 Token
```typescript
// app/api/orders/route.ts 第 44-86 行
const token = request.headers.get('authorization')?.replace('Bearer ', '')
const supabase = createClient(supabaseUrl, supabaseAnonKey, { ... })
await supabase.auth.setSession({ access_token: token, refresh_token: '' })
const { data: { user } } = await supabase.auth.getUser()
```

---

## 六、潜在问题分析

### 6.1 可能导致本地正常、生产环境 401 的原因

基于代码分析，以下是**最可疑的问题点**：

#### 🔴 问题 1：前端未调用 API（当前状态）

**问题描述**：
- 前端代码（`app/checkout/page.tsx`）使用 `orderStore.createOrder()` 在 localStorage 中创建订单
- **没有调用 `/api/orders` API**
- 如果未来要使用 API，需要修改前端代码

**影响**：
- 如果前端开始调用 API 但未正确传递 token，会导致 401 错误

**解决建议**：
- 修改 `app/checkout/page.tsx`，在创建订单时调用 `/api/orders` API
- 确保从 `supabase.auth.getSession()` 获取 token 并添加到请求头

---

#### 🔴 问题 2：Token 未正确传递到 API

**问题描述**：
- API 期望从 `Authorization: Bearer <token>` 请求头获取 token
- 如果前端调用 API 时忘记添加此请求头，会返回 401

**代码位置**：
- `app/api/orders/route.ts` 第 44-52 行

**解决建议**：
- 确保所有调用 `/api/orders` 的代码都包含 `Authorization` 请求头
- 使用统一的 API 客户端函数封装请求逻辑

---

#### 🟡 问题 3：Token 过期且未刷新

**问题描述**：
- `access_token` 通常有较短的过期时间（如 1 小时）
- 如果用户长时间未操作，token 可能过期
- API 路由中 `refresh_token` 被设置为空字符串，无法刷新 token

**代码位置**：
- `app/api/orders/route.ts` 第 63-66 行：`refresh_token: ''`

**解决建议**：
- 前端在调用 API 前检查 token 是否过期，如果过期则刷新
- 或者在 API 路由中支持使用 `refresh_token` 刷新 session

---

#### 🟡 问题 4：环境变量配置错误

**问题描述**：
- Vercel 生产环境中 `NEXT_PUBLIC_SUPABASE_URL` 或 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 可能配置错误
- 或者使用了错误的 Supabase 项目（开发环境的项目）

**代码位置**：
- `app/api/orders/route.ts` 第 9-14 行

**解决建议**：
- 检查 Vercel 环境变量配置
- 确保生产环境使用正确的 Supabase 项目 URL 和 key

---

#### 🟡 问题 5：Middleware 行为差异

**问题描述**：
- `middleware.ts` 使用 `@supabase/auth-helpers-nextjs` 的 `createMiddlewareClient`
- 该库在开发和生产环境的行为可能不同（特别是 cookie 处理）
- 但当前代码未使用 middleware 的结果，可能是遗留代码

**代码位置**：
- `middleware.ts` 第 8-10 行

**解决建议**：
- 如果不需要 middleware 处理认证，可以考虑移除或注释掉
- 或者明确 middleware 的作用（例如仅用于刷新 cookie-based session）

---

### 6.2 问题优先级总结

| 优先级 | 问题 | 严重程度 | 可能性 |
|--------|------|---------|--------|
| 🔴 P0 | 前端未调用 API（当前状态） | 高 | 100% |
| 🔴 P1 | Token 未正确传递 | 高 | 高（如果前端开始调用 API） |
| 🟡 P2 | Token 过期未刷新 | 中 | 中 |
| 🟡 P2 | 环境变量配置错误 | 中 | 中 |
| 🟢 P3 | Middleware 行为差异 | 低 | 低 |

---

## 七、总结与建议

### 7.1 当前状态总结

1. **认证实现**：
   - ✅ 前端使用 Supabase SDK，session 存储在 localStorage
   - ✅ 订单 API 已实现基于 Bearer Token 的认证
   - ❌ 前端代码尚未调用订单 API，仍使用 localStorage 存储订单

2. **环境差异**：
   - ⚠️ 代码中无环境变量分支逻辑
   - ⚠️ Middleware 使用 auth-helpers，但行为未明确

3. **潜在问题**：
   - 🔴 如果前端开始调用 API 但未正确传递 token，会导致 401
   - 🟡 Token 过期处理不完善
   - 🟡 环境变量需要确认配置正确

### 7.2 建议的修复步骤

1. **如果前端要开始使用 API**：
   - 修改 `app/checkout/page.tsx`，在创建订单时调用 `/api/orders`
   - 确保从 `supabase.auth.getSession()` 获取 token 并添加到请求头
   - 添加错误处理（401 时提示用户重新登录）

2. **改进 API 路由**：
   - 考虑使用统一的 Supabase 客户端创建函数
   - 支持 `refresh_token` 以处理 token 过期
   - 添加更详细的错误日志

3. **环境配置检查**：
   - 确认 Vercel 环境变量已正确配置
   - 考虑使用不同的 Supabase 项目用于开发和生产环境

4. **Middleware 清理**：
   - 如果不需要 middleware 处理认证，考虑移除或明确其用途

---

## 附录：关键文件路径索引

- Supabase 客户端：`lib/supabaseClient.ts`, `lib/supabaseServer.ts`
- 认证状态管理：`store/authStore.tsx`
- 订单 API：`app/api/orders/route.ts`
- 订单状态管理：`store/orderStore.tsx`
- Middleware：`middleware.ts`
- 结算页面：`app/checkout/page.tsx`
- 登录页面：`app/login/page.tsx`
- 注册页面：`app/register/page.tsx`

