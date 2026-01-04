# Token 刷新机制实现说明

## 一、思路解释（面向小白）

### 问题背景

想象一下，登录凭证就像一张**临时通行证**：
- 这张通行证有**有效期**（比如 1 小时）
- 过期后，即使你还在网站里，系统也认为你"未登录"
- 提交订单时，如果通行证过期了，服务器会拒绝你的请求（返回 401 错误）

### 为什么 `getSession()` 可能返回过期的 token？

**`getSession()` 的工作原理**：
- 它就像从你的"钱包"（localStorage）里拿出通行证
- 它**不会检查**通行证是否过期
- 即使通行证已经过期了，它仍然会把它给你
- 就像你从钱包里拿出一张过期的电影票，它还是电影票，只是不能用了

**代码示例**：
```typescript
// ❌ 这种方式可能拿到过期的 token
const { data } = await supabase.auth.getSession()
const token = data.session.access_token  // 这个 token 可能已经过期了！
```

### 为什么 `refreshSession()` 可以拿到最新的 token？

**`refreshSession()` 的工作原理**：
- 它会**主动向服务器请求**一张新的通行证
- 服务器会检查你的旧通行证是否还有效（即使过期了，只要 refresh_token 有效，就能换新证）
- 如果旧证还能换新证，服务器会给你一张**全新的、有效的**通行证
- 就像用一张过期的电影票，去售票处换成一张新票

**代码示例**：
```typescript
// ✅ 这种方式能确保拿到有效的 token
const { data } = await supabase.auth.refreshSession()
const token = data.session.access_token  // 这个 token 是新鲜的、有效的！
```

### 为什么这样做能避免 401？

**问题链**：
1. 用户登录后，拿到一张有效期 1 小时的通行证（access_token）
2. 1 小时后，通行证过期了
3. 用户点击"提交订单"，前端用 `getSession()` 拿到了过期的通行证
4. 前端把过期的通行证发给服务器
5. 服务器检查通行证，发现过期了 → 返回 401 错误

**解决方案**：
1. 用户点击"提交订单"前，前端先用 `refreshSession()` 向服务器换一张新通行证
2. 如果旧通行证还能换（refresh_token 有效），服务器会给一张新的
3. 前端用新的通行证发送请求
4. 服务器检查新通行证，发现是有效的 → 处理请求，返回成功

**关键点**：
- `refreshSession()` 会在发送请求**之前**就确保 token 是有效的
- 即使原来的 token 过期了，只要 refresh_token 还有效，就能换到新 token
- 这样就避免了发送过期 token 导致 401 的情况

---

## 二、完整修改后的函数

```typescript
// 创建订单到服务器（调用后端 API）
const createOrderOnServer = async (): Promise<{ success: boolean; orderId?: string; error?: string }> => {
  try {
    // 1. 刷新 session 以获取最新的 token（避免使用过期的 token）
    // 说明：getSession() 只是从 localStorage 读取，可能返回过期的 token
    // refreshSession() 会主动向服务器请求新的 token，确保 token 是有效的
    const { data, error } = await supabase.auth.refreshSession()

    if (error || !data.session) {
      return {
        success: false,
        error: '请重新登录'
      }
    }

    // 2. 从刷新后的 session 中读取 access_token 和 refresh_token
    const accessToken = data.session.access_token
    // refresh_token 暂时保留，但不传给 API（API 当前不使用 refresh_token）
    const refreshToken = data.session.refresh_token

    // 3. 准备订单项数据（只处理普通商品，API 只支持 product_id 为 string 的商品）
    const apiItems = cartItemsWithProducts
      .filter(item => item.type === 'product') // 只处理普通商品
      .map(item => {
        if (item.type === 'product') {
          const price = isNormalizedProduct(item.product)
            ? item.product.currentPrice
            : item.product.price
          return {
            product_id: String(item.product.id), // API 要求 product_id 为 string
            quantity: item.quantity,
            price_each: price
          }
        }
        return null
      })
      .filter((item): item is { product_id: string; quantity: number; price_each: number } => item !== null)

    // 如果过滤后没有商品（说明只有 build 或 customBuild），提示用户
    if (apiItems.length === 0 && cartItemsWithProducts.length > 0) {
      return {
        success: false,
        error: '当前订单包含整机配置，暂不支持在线下单，请使用普通商品'
      }
    }

    if (apiItems.length === 0) {
      return {
        success: false,
        error: '购物车为空，无法创建订单'
      }
    }

    // 4. 向后端发送请求（使用刷新后的最新 token）
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`  // 使用刷新后的最新 token
      },
      body: JSON.stringify({
        items: apiItems
      })
    })

    // 5. 解析响应
    const result = await response.json()

    // 根据状态码处理响应
    if (response.status === 200 || response.status === 201) {
      // 成功
      return {
        success: true,
        orderId: result.order_id
      }
    } else if (response.status === 401) {
      // 401 未授权（理论上不应该再出现，因为我们已经刷新了 token）
      return {
        success: false,
        error: '登录已过期，请重新登录'
      }
    } else {
      // 其他错误
      return {
        success: false,
        error: result.message || '创建订单失败，请稍后再试'
      }
    }
  } catch (error) {
    console.error('创建订单失败:', error)
    return {
      success: false,
      error: '网络错误，请检查网络连接后重试'
    }
  }
}
```

---

## 三、测试步骤

### 测试场景 1：正常情况（Token 未过期）

1. **登录账户**
   - 访问 `http://localhost:3000/login`
   - 输入邮箱和密码登录
   - 确认登录成功

2. **添加商品到购物车**
   - 浏览商品页面
   - 添加至少一个普通商品到购物车

3. **立即提交订单**
   - 进入结算页面
   - 填写收货信息
   - 点击"提交订单"
   - **预期结果**：订单创建成功，跳转到订单列表页

4. **验证数据库**
   - 打开 Supabase 控制台
   - 查看 `orders` 表，应该能看到新创建的订单

---

### 测试场景 2：Token 过期的情况（关键测试）

1. **登录账户**
   - 访问登录页面并登录

2. **等待 Token 过期**（或手动模拟）
   
   **方法 1：真实等待**
   - 登录后等待 1 小时（Supabase access_token 通常有效期 1 小时）
   - 在此期间不要关闭浏览器

   **方法 2：手动模拟过期**（推荐，用于快速测试）
   - 打开浏览器控制台（F12）
   - 运行以下代码，手动将 token 设置为过期：
     ```javascript
     const { data } = await supabase.auth.getSession()
     if (data.session) {
       // 将过期时间设置为过去的时间
       data.session.expires_at = Math.floor(Date.now() / 1000) - 3600 // 1小时前
       // 保存到 localStorage（模拟过期状态）
       await supabase.auth.setSession(data.session)
       console.log('Token 已设置为过期状态')
     }
     ```

3. **验证 Token 是否过期**
   - 在控制台运行：
     ```javascript
     const { data } = await supabase.auth.getSession()
     if (data.session) {
       const isExpired = new Date() > new Date(data.session.expires_at * 1000)
       console.log('Token 是否过期:', isExpired)
     }
     ```
   - 应该显示 `Token 是否过期: true`

4. **提交订单**
   - 进入结算页面
   - 填写收货信息
   - 点击"提交订单"
   - **预期结果**：
     - `refreshSession()` 会刷新 token
     - 订单创建成功（不会返回 401）
     - 跳转到订单列表页

5. **验证 Token 已刷新**
   - 在控制台运行：
     ```javascript
     const { data } = await supabase.auth.getSession()
     if (data.session) {
       const isExpired = new Date() > new Date(data.session.expires_at * 1000)
       console.log('Token 是否过期:', isExpired)
       console.log('新的过期时间:', new Date(data.session.expires_at * 1000))
     }
     ```
   - 应该显示 `Token 是否过期: false`
   - 过期时间应该是未来的时间

---

### 测试场景 3：Refresh Token 也过期的情况

1. **前提条件**：
   - Refresh token 通常有效期 30 天
   - 如果用户 30 天未登录，refresh token 也会过期
   - 这种情况很难手动模拟，但需要了解处理逻辑

2. **预期行为**：
   - `refreshSession()` 会返回错误
   - 函数返回 `{ success: false, error: '请重新登录' }`
   - 前端显示错误提示，2 秒后跳转到登录页

3. **验证方法**：
   - 查看浏览器控制台的网络请求
   - 找到 `refreshSession` 相关的请求
   - 查看响应状态码和错误信息

---

### 测试场景 4：网络错误情况

1. **模拟网络错误**：
   - 打开浏览器开发者工具（F12）
   - 切换到 Network 标签
   - 在请求前选择 "Offline"（离线模式）

2. **提交订单**：
   - 点击"提交订单"
   - **预期结果**：
     - `refreshSession()` 或 `fetch()` 会失败
     - 函数返回 `{ success: false, error: '网络错误，请检查网络连接后重试' }`
     - 前端显示错误提示

---

## 四、关于 API 是否需要修改的建议

### 当前状态

**前端代码**：
- ✅ 已修改：使用 `refreshSession()` 刷新 token
- ✅ 获取了 `refresh_token`（但暂时不传给 API）

**API 代码**（`app/api/orders/route.ts`）：
- ❌ 只使用 `access_token`
- ❌ `refresh_token: ''`（空字符串）
- ❌ 无法刷新过期的 token

### 建议：**暂时不需要修改 API**

**理由**：

1. **前端已经解决了主要问题**：
   - 通过 `refreshSession()`，前端在发送请求前就确保了 token 是有效的
   - 如果 token 过期，前端会先刷新，然后发送新的有效 token
   - API 收到的 token 应该是有效的，不会过期

2. **API 的职责更清晰**：
   - API 只负责验证 token 是否有效
   - 刷新 token 是前端的职责
   - 这样的设计更符合 RESTful API 的原则

3. **减少复杂性**：
   - 如果 API 也处理 token 刷新，需要更多的错误处理逻辑
   - 当前方案更简单、更容易维护

### 何时需要修改 API？

**以下情况可能需要修改 API**：

1. **如果 `refreshSession()` 在某些情况下失败，但仍想继续处理请求**：
   - 例如：refresh_token 也过期了，但想给用户一次机会
   - 但这种情况通常应该让用户重新登录，而不是在 API 中处理

2. **如果 API 需要支持更长的会话时间**：
   - 例如：某些操作需要很长时间（如批量处理）
   - 可以在 API 中检测 token 即将过期，主动刷新
   - 但订单创建是短操作，不需要这种机制

3. **如果有多客户端场景**：
   - 例如：移动端和 Web 端同时使用
   - 可能需要统一的 token 刷新机制
   - 但当前项目是纯 Web 应用，不需要

### 未来的优化方向（可选）

如果将来需要进一步优化，可以考虑：

1. **在 API 中添加 token 验证的详细日志**：
   - 记录 token 过期时间
   - 记录验证失败的原因
   - 便于排查问题

2. **在 API 中支持 refresh_token（可选）**：
   - 如果前端发送了 refresh_token，API 可以在 token 过期时尝试刷新
   - 但这不是必须的，因为前端已经处理了

3. **添加 token 刷新的重试机制**：
   - 如果 `refreshSession()` 失败（网络错误），可以重试一次
   - 但需要避免无限重试

---

## 五、总结

### 本次修改的核心点

1. ✅ **将 `getSession()` 改为 `refreshSession()`**：
   - 确保在发送请求前，token 是有效的
   - 如果 token 过期，会自动刷新

2. ✅ **保留了 `refresh_token`**：
   - 虽然当前不传给 API，但保留下来便于未来扩展

3. ✅ **错误处理**：
   - 如果刷新失败，返回错误，前端会提示用户重新登录

### 预期效果

- ✅ **解决 401 错误**：通过刷新 token，确保发送的 token 是有效的
- ✅ **用户体验更好**：不需要用户手动重新登录（只要 refresh_token 有效）
- ✅ **代码更健壮**：主动处理 token 过期的情况

### 注意事项

- ⚠️ **如果 refresh_token 也过期了**（通常 30 天），用户需要重新登录
- ⚠️ **网络错误时**，会提示用户检查网络连接
- ⚠️ **API 代码暂时不需要修改**，前端已经解决了主要问题

