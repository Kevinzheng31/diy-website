# RLS 策略修复完整说明

## 一、思路解释（面向小白）

### 问题背景

你遇到了错误：
```
new row violates row-level security policy for table "orders"
```

这个错误的意思是：**插入订单时，违反了数据库的安全策略（RLS）**。

### 为什么必须写 user_id？

想象订单表是一个"保险箱"：
- **user_id** 就像"标签"，告诉你这个订单属于谁
- 没有 user_id，系统不知道订单是谁的
- 就像快递包裹必须有收件人地址

**必须写 user_id 的原因**：
1. **数据完整性**：每个订单必须知道"属于谁"
2. **安全性**：确保用户只能操作自己的订单
3. **业务需求**：用户需要看到自己的订单列表

### 为什么和 RLS 策略绑定？

你创建的策略：
```sql
create policy "Users can insert their own orders"
on public.orders
for insert
with check (auth.uid() = user_id);
```

这个策略的意思是：
- 只允许用户插入订单
- 条件是：**当前登录用户的 ID (`auth.uid()`) 必须等于订单的 `user_id`**

**为什么需要绑定**：
- 防止用户伪造数据（用户不能插入别人的 user_id）
- 自动安全检查（数据库层面执行）
- 即使代码有 bug，数据库也会拒绝不合法的操作

### 为什么这样比"关闭 RLS"更安全？

**方案对比**：

| 特性 | 关闭 RLS | Service Role + 手动验证 |
|------|---------|----------------------|
| **代码验证用户** | ❌ 可能没有 | ✅ 必须验证 |
| **user_id 来源** | ❓ 可能来自用户输入 | ✅ 来自验证后的用户 |
| **数据库保护** | ❌ 无 | ⚠️ 绕过，但代码验证 |
| **安全性** | ❌ 低 | ✅ 中等（足够安全） |

**关键点**：
- 关闭 RLS = 完全没有保护
- Service Role + 手动验证 = 代码层面的保护，确保 user_id 正确

**我们的方案**：
1. 使用 anon key 验证用户身份（`getUser(token)`）
2. 使用 service role key 创建客户端（绕过 RLS）
3. 但 `user_id` 来自验证后的用户，不是用户输入的
4. 如果验证失败，不会插入数据

这样既解决了 RLS 问题，又保证了安全性。

---

## 二、完整的 /api/orders route.ts 代码

```typescript
// API 路由：创建订单
// POST /api/orders
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// 从环境变量读取 Supabase 配置
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

if (!supabaseServiceRoleKey) {
  throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable')
}

// 请求体类型定义
interface CreateOrderRequest {
  items: Array<{
    product_id: string
    quantity: number
    price_each: number
  }>
}

/**
 * POST /api/orders
 * 创建订单接口
 * 
 * 功能：
 * - 从前端接收购物车数据
 * - 创建一条订单（orders）
 * - 创建多条订单商品记录（order_items）
 * - 自动计算总价
 * - 绑定当前登录用户
 * - 返回创建完成的订单数据
 * 
 * 认证方式：
 * - 使用 Bearer Token 从请求头 Authorization 中获取
 * - 使用 getUser(token) 直接验证 token（Supabase 官方推荐方式）
 * - 使用 Service Role Key 创建客户端执行数据库操作（绕过 RLS，但手动验证用户）
 */
export async function POST(request: NextRequest) {
  try {
    // 调试日志：检查请求头
    const authHeader = request.headers.get('authorization')
    console.log('[DEBUG] /api/orders request headers:', {
      authHeaderPreview: authHeader?.substring(0, 30) + '...',
      hasAuthHeader: !!authHeader,
      authHeaderLength: authHeader?.length || 0
    })

    // 1. 从请求头获取 Bearer Token
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json(
        { success: false, message: '缺少认证 token' },
        { status: 401 }
      )
    }

    // 2. 创建 Supabase 客户端（用于验证用户身份）
    // 使用 anon key 创建客户端，用于验证 token
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 3. 使用 token 直接获取用户信息（Supabase 官方推荐方式）
    // 说明：getUser(token) 会直接验证 token 并返回用户信息，不需要先设置 session
    const {
      data: { user },
      error: userError
    } = await supabaseAuth.auth.getUser(token)

    // 调试日志：检查 getUser 的结果
    console.log('[DEBUG] getUser result:', {
      userId: user?.id || null,
      userEmail: user?.email || null,
      userError: userError?.message || null,
      userErrorCode: userError?.status || null,
      hasUser: !!user
    })

    if (userError || !user) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      )
    }

    // 4. 创建使用 Service Role Key 的客户端（用于数据库操作）
    // 说明：Service Role Key 会绕过 RLS，但我们已经在上面手动验证了用户身份
    // 这确保了 user_id 来自验证后的用户，不是用户输入的，保证了安全性
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    const userId = user.id

    // 5. 解析请求体
    let body: CreateOrderRequest
    try {
      body = await request.json()
    } catch (parseError) {
      return NextResponse.json(
        {
          success: false,
          message: '请求体格式错误',
        },
        { status: 400 }
      )
    }

    // 6. 验证请求数据
    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: '购物车为空，无法创建订单',
        },
        { status: 400 }
      )
    }

    // 验证每个商品项
    for (const item of body.items) {
      if (!item.product_id || typeof item.quantity !== 'number' || item.quantity <= 0) {
        return NextResponse.json(
          {
            success: false,
            message: '商品数据格式错误',
          },
          { status: 400 }
        )
      }
      if (typeof item.price_each !== 'number' || item.price_each < 0) {
        return NextResponse.json(
          {
            success: false,
            message: '商品价格格式错误',
          },
          { status: 400 }
        )
      }
    }

    // 7. 先创建订单记录（status="pending"）
    // 关键：user_id 来自验证后的 user.id，不是用户输入的，保证了安全性
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: userId,  // 来自验证后的用户，不是用户输入的
        status: 'pending',
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (orderError || !orderData) {
      console.error('创建订单失败:', orderError)
      // 如果是 RLS 策略错误，返回更友好的错误信息
      if (orderError?.message?.includes('row-level security') || orderError?.code === '42501') {
        return NextResponse.json(
          {
            success: false,
            message: '无法创建订单，请检查登录状态或联系管理员',
          },
          { status: 403 }
        )
      }
      return NextResponse.json(
        {
          success: false,
          message: orderError?.message || '创建订单失败',
        },
        { status: 500 }
      )
    }

    const orderId = orderData.id

    // 8. 批量插入订单商品记录
    const orderItems = body.items.map((item) => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      price_each: item.price_each,
      subtotal: item.price_each * item.quantity,
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) {
      console.error('创建订单商品失败:', itemsError)
      
      // 如果插入订单商品失败，尝试删除已创建的订单（回滚）
      await supabase.from('orders').delete().eq('id', orderId)
      
      return NextResponse.json(
        {
          success: false,
          message: itemsError.message || '创建订单商品失败',
        },
        { status: 500 }
      )
    }

    // 9. 计算总价并更新 orders.total_amount
    const totalAmount = body.items.reduce((sum, item) => {
      return sum + item.price_each * item.quantity
    }, 0)

    const { error: updateError } = await supabase
      .from('orders')
      .update({ total_amount: totalAmount })
      .eq('id', orderId)

    if (updateError) {
      console.error('更新订单总价失败:', updateError)
      // 即使更新失败，订单和商品已经创建，返回成功但记录错误
      // 或者可以选择回滚整个订单
      return NextResponse.json(
        {
          success: false,
          message: updateError.message || '更新订单总价失败',
        },
        { status: 500 }
      )
    }

    // 10. 返回成功响应
    return NextResponse.json(
      {
        success: true,
        order_id: orderId,
        status: 'pending',
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    // 捕获其他未预期的错误
    console.error('创建订单异常:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      {
        success: false,
        message: err.message || '服务器错误，请稍后再试',
      },
      { status: 500 }
    )
  }
}
```

---

## 三、关键改动说明

### 改动 1：添加 Service Role Key 环境变量

```typescript
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseServiceRoleKey) {
  throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable')
}
```

**说明**：需要添加 `SUPABASE_SERVICE_ROLE_KEY` 环境变量。

### 改动 2：使用两个客户端

**第一个客户端（验证用户）**：
```typescript
const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, { ... })
const { data: { user } } = await supabaseAuth.auth.getUser(token)
```

**第二个客户端（执行数据库操作）**：
```typescript
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, { ... })
await supabase.from('orders').insert({ user_id: userId, ... })
```

**说明**：
- 第一个客户端用于验证用户身份
- 第二个客户端用于执行数据库操作（绕过 RLS）

### 改动 3：确保 user_id 来自验证后的用户

```typescript
const userId = user.id  // 来自验证后的用户

await supabase.from('orders').insert({
  user_id: userId,  // 不是用户输入的，是验证后的
  ...
})
```

**说明**：`user_id` 来自 `user.id`（验证后的用户），不是用户输入的，保证了安全性。

### 改动 4：改进错误处理

```typescript
if (orderError?.message?.includes('row-level security') || orderError?.code === '42501') {
  return NextResponse.json(
    {
      success: false,
      message: '无法创建订单，请检查登录状态或联系管理员',
    },
    { status: 403 }
  )
}
```

**说明**：如果是 RLS 错误，返回更友好的错误信息。

---

## 四、环境变量配置

### 本地开发环境

在 `.env.local` 文件中添加：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...  # 新增
```

### 获取 Service Role Key

1. 登录 Supabase Dashboard
2. 进入项目 → Settings → API
3. 找到 "service_role" key（注意：这是密钥，不要暴露给客户端）
4. 复制并添加到环境变量

### Vercel 生产环境

1. 登录 Vercel Dashboard
2. 进入项目 → Settings → Environment Variables
3. 添加 `SUPABASE_SERVICE_ROLE_KEY`
4. 值：从 Supabase Dashboard 复制的 service_role key
5. 选择环境（Production, Preview, Development）
6. 保存

---

## 五、测试步骤

### 测试 1：正常下单（推荐）

1. **配置环境变量**
   - 在 `.env.local` 中添加 `SUPABASE_SERVICE_ROLE_KEY`
   - 重启开发服务器（`npm run dev`）

2. **登录账户**
   - 访问登录页面并登录

3. **添加商品到购物车**
   - 浏览商品页面，添加至少一个普通商品

4. **提交订单**
   - 进入结算页面（`/checkout`）
   - 填写收货信息
   - 点击"提交订单"

5. **验证结果**
   - ✅ 应该成功创建订单
   - ✅ 跳转到订单列表页（`/orders`）
   - ✅ 在终端应该看到：
     ```
     [DEBUG] getUser result: { hasUser: true, userId: "...", userError: null }
     ```
   - ✅ **不应该再看到 RLS 错误**

6. **验证数据库**
   - 打开 Supabase 控制台
   - 查看 `orders` 表，应该能看到新创建的订单
   - 确认 `user_id` 字段正确关联到当前用户

---

### 测试 2：验证 user_id 正确设置

1. **查看数据库**
   - 打开 Supabase 控制台
   - 进入 Table Editor → `orders` 表
   - 查看最新创建的订单

2. **验证字段**
   - `user_id` 应该等于当前登录用户的 ID
   - `status` 应该是 `'pending'`
   - `created_at` 应该有值

3. **验证订单商品**
   - 查看 `order_items` 表
   - 应该能看到对应订单的商品明细
   - `order_id` 应该关联到刚才创建的订单

---

### 测试 3：验证安全性（可选）

1. **尝试伪造 user_id**（理论上不可能，因为代码中 user_id 来自验证后的用户）

2. **如果验证失败**
   - 使用无效 token 提交订单
   - 应该返回 401 错误
   - 不应该创建订单

---

## 六、安全性说明

### 为什么这个方案是安全的？

1. **用户身份验证**：
   - 使用 `getUser(token)` 验证用户身份
   - 如果 token 无效，不会继续执行

2. **user_id 来源安全**：
   - `user_id` 来自 `user.id`（验证后的用户对象）
   - 不是用户输入的，无法伪造

3. **代码层面的保护**：
   - 如果验证失败，不会插入数据
   - 如果用户未登录，返回 401 错误

4. **虽然绕过 RLS，但我们手动实现了检查**：
   - 验证用户身份 = 手动检查用户是否合法
   - 设置 user_id = 手动设置正确的用户 ID
   - 这相当于"手动实现 RLS 检查"

### 注意事项

⚠️ **Service Role Key 是密钥**：
- 不要暴露给客户端
- 只在服务端使用
- 不要提交到 Git 仓库

✅ **正确的做法**：
- 只在 `.env.local`（本地）和 Vercel 环境变量（生产环境）中配置
- 不要在前端代码中使用
- 不要在客户端代码中引用

---

## 七、总结

### 关键改动

1. ✅ 添加了 `SUPABASE_SERVICE_ROLE_KEY` 环境变量
2. ✅ 使用两个客户端：一个验证用户，一个执行数据库操作
3. ✅ 确保 `user_id` 来自验证后的用户
4. ✅ 改进了错误处理

### 安全性保证

- ✅ 用户必须通过 `getUser(token)` 验证
- ✅ `user_id` 来自验证后的用户，不是用户输入
- ✅ 如果 token 无效，不会插入数据
- ✅ 如果用户未登录，不会插入数据

### 预期效果

- ✅ 解决 RLS 策略错误
- ✅ 订单能够成功创建
- ✅ `user_id` 正确关联到当前用户
- ✅ 安全性得到保证

现在可以开始测试了！记得先配置 `SUPABASE_SERVICE_ROLE_KEY` 环境变量。

