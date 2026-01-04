# API 认证方式改进说明

## 一、为什么 setSession() 在服务端失败？（面向小白）

### 问题背景

想象一下，`setSession()` 就像在一个"房间"里设置一个"通行证"：

- **客户端（浏览器）**：这个"房间"是浏览器的 localStorage，`setSession()` 可以正常工作
- **服务端（API 路由）**：这个"房间"是 Node.js 服务器，**没有 localStorage**，所以 `setSession()` 无法工作

### 详细解释

#### setSession() 的工作原理

`setSession()` 的目的是：
1. 将 token 保存到某个"存储空间"（通常是 localStorage）
2. 后续的 API 调用会自动使用这个 token

**在浏览器中**：
- ✅ 有 localStorage，可以保存 token
- ✅ `setSession()` 可以正常工作

**在服务端（Node.js/API 路由）中**：
- ❌ 没有 localStorage（Node.js 环境没有浏览器 API）
- ❌ `setSession()` 试图保存 token，但找不到存储空间
- ❌ 结果是 "Auth session missing" 错误

### 类比理解

就像你试图把东西放进一个不存在的抽屉：
- **浏览器**：有抽屉（localStorage），可以放东西 ✅
- **服务器**：没有抽屉，放不进去 ❌

### 为什么 getUser(token) 可以工作？

`getUser(token)` 的方式更直接：
- 不需要"存储空间"
- 直接使用 token 验证用户身份
- 验证成功后立即返回用户信息
- 不需要设置 session

**类比**：
- `setSession()`：先存起来，再用（但服务器没地方存）
- `getUser(token)`：直接用，不需要存（更简单、更直接）

---

## 二、完整修改后的代码

### `app/api/orders/route.ts`

```typescript
// API 路由：创建订单
// POST /api/orders
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// 从环境变量读取 Supabase 配置
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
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

    // 2. 创建 Supabase 客户端（服务端模式）
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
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
    } = await supabase.auth.getUser(token)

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

    const userId = user.id

    // 4. 解析请求体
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

    // 5. 验证请求数据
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

    // 6. 先创建订单记录（status="pending"）
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: userId,
        status: 'pending',
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (orderError || !orderData) {
      console.error('创建订单失败:', orderError)
      return NextResponse.json(
        {
          success: false,
          message: orderError?.message || '创建订单失败',
        },
        { status: 500 }
      )
    }

    const orderId = orderData.id

    // 7. 批量插入订单商品记录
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

    // 8. 计算总价并更新 orders.total_amount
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

    // 9. 返回成功响应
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

### 改动 1：移除了 setSession() 调用

**原来的代码**：
```typescript
// ❌ 旧方式：先设置 session
const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
  access_token: token,
  refresh_token: '',
})

// 然后获取用户
const { data: { user }, error: userError } = await supabase.auth.getUser()
```

**新的代码**：
```typescript
// ✅ 新方式：直接使用 token 获取用户
const { data: { user }, error: userError } = await supabase.auth.getUser(token)
```

### 改动 2：简化了错误处理

- 移除了 `setSession` 的错误检查
- 直接检查 `getUser` 的结果
- 错误消息改为 "Unauthorized"（更简洁）

### 改动 3：保留了所有业务逻辑

- ✅ 订单创建逻辑完全不变
- ✅ 数据验证逻辑完全不变
- ✅ 错误处理逻辑完全不变
- ✅ 只修改了认证部分

---

## 四、简单测试步骤

### 测试 1：正常下单（推荐）

1. **登录账户**
   - 访问 `http://localhost:3000/login`
   - 输入邮箱和密码登录

2. **添加商品到购物车**
   - 浏览商品页面
   - 添加至少一个普通商品到购物车

3. **提交订单**
   - 进入结算页面（`/checkout`）
   - 填写收货信息
   - 点击"提交订单"

4. **验证结果**
   - ✅ 应该成功创建订单
   - ✅ 跳转到订单列表页（`/orders`）
   - ✅ 在浏览器控制台应该看到：
     ```
     [DEBUG] refreshSession result: { hasSession: true, isExpired: false, ... }
     [DEBUG] sending fetch with token: { tokenLength: 200, ... }
     ```
   - ✅ 在终端/Vercel 日志应该看到：
     ```
     [DEBUG] /api/orders request headers: { hasAuthHeader: true, ... }
     [DEBUG] getUser result: { hasUser: true, userId: "...", userError: null }
     ```

5. **验证数据库**
   - 打开 Supabase 控制台
   - 查看 `orders` 表，应该能看到新创建的订单
   - 查看 `order_items` 表，应该能看到订单的商品明细

---

### 测试 2：验证 getUser 成功（关键验证）

1. **查看日志**
   - 提交订单后，查看终端/Vercel 日志
   - 找到 `[DEBUG] getUser result` 日志

2. **检查关键字段**
   ```
   [DEBUG] getUser result: {
     userId: "user-uuid-here",  // ✅ 应该有值
     userEmail: "user@example.com",  // ✅ 应该有值
     userError: null,  // ✅ 应该是 null（关键！）
     hasUser: true  // ✅ 应该是 true
   }
   ```

3. **如果成功**
   - ✅ `userError` 应该是 `null`
   - ✅ `hasUser` 应该是 `true`
   - ✅ `userId` 应该有值
   - ✅ 不会返回 401 错误

---

### 测试 3：未登录的情况（验证错误处理）

1. **退出登录**
   - 点击退出登录

2. **尝试提交订单**
   - 进入结算页面
   - 填写信息并提交

3. **验证结果**
   - ✅ 应该被重定向到登录页
   - ✅ 或者显示错误提示："请重新登录"

---

### 测试 4：无效 token 的情况（可选）

1. **在浏览器控制台运行**：
   ```javascript
   // 手动发送一个无效 token 的请求
   fetch('/api/orders', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json',
       'Authorization': 'Bearer invalid-token-here'
     },
     body: JSON.stringify({
       items: [{ product_id: 'test', quantity: 1, price_each: 100 }]
     })
   }).then(r => r.json()).then(console.log)
   ```

2. **验证结果**
   - ✅ 应该返回 401 错误
   - ✅ 错误消息：`{ success: false, message: "Unauthorized" }`
   - ✅ 在日志中应该看到：
     ```
     [DEBUG] getUser result: {
       userError: "Invalid JWT" 或类似错误,
       hasUser: false
     }
     ```

---

## 五、对比：新旧方式的区别

| 特性 | 旧方式（setSession） | 新方式（getUser） |
|------|---------------------|------------------|
| **步骤数** | 2 步（setSession + getUser） | 1 步（getUser） |
| **服务端兼容性** | ❌ 失败（需要 localStorage） | ✅ 成功（不需要存储） |
| **代码复杂度** | 更复杂 | 更简单 |
| **Supabase 推荐** | ❌ 不推荐用于服务端 | ✅ 官方推荐 |
| **错误处理** | 需要检查两次错误 | 只需要检查一次 |

---

## 六、为什么新方式更好？

### 1. **符合 Supabase 官方推荐**

Supabase 官方文档明确推荐在服务端使用 `getUser(token)` 而不是 `setSession()`。

### 2. **更简单**

- 只需一步：`getUser(token)`
- 不需要先设置 session
- 代码更简洁

### 3. **更可靠**

- 不依赖 localStorage（服务端没有）
- 直接验证 token
- 减少出错的可能性

### 4. **更高效**

- 少了一次 API 调用（不需要 setSession）
- 直接获取用户信息
- 性能更好

---

## 七、总结

### 关键改动

1. ✅ **移除了 `setSession()` 调用**
2. ✅ **改为使用 `getUser(token)` 直接验证**
3. ✅ **简化了错误处理逻辑**
4. ✅ **保留了所有业务逻辑**

### 预期效果

- ✅ 解决 "Auth session missing" 错误
- ✅ API 可以正常验证用户身份
- ✅ 不再返回 401 错误（如果 token 有效）
- ✅ 代码更简洁、更可靠

### 验证重点

- ✅ `getUser result.userError` 应该是 `null`
- ✅ `getUser result.hasUser` 应该是 `true`
- ✅ 订单能够成功创建

现在可以开始测试了！如果 `getUser result.userError` 为 `null`，说明认证成功，订单应该能够正常创建。

