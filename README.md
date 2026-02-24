# PC&Peripherals 电脑装机电商平台（前端）  
# PC&Peripherals E-Commerce Platform (Frontend)

## 📝 项目简介 | Project Overview
这是一个用于在线选择与配置电脑配件的 PC&Peripherals 装机电商平台（前端项目）。  
用户可以浏览商品、收藏配件、加入购物车、进行模拟结算，并获得基础的兼容性提示。

This is a frontend project for the PC&Peripherals e-commerce platform.  
Users can browse products, add items to cart, manage favorites, go through a simulated checkout process, and receive basic compatibility tips.

---

## 🛠 技术栈 | Tech Stack
- Next.js 14  
- TypeScript  
- Tailwind CSS  
- localStorage（用于本地数据保存）  
- localStorage (for temporary data storage)

---

## 🛒 主要功能 | Key Features

### 🔍 商品与购物 | Shopping
- 浏览商品、查看详情  
- 加入购物车 / 修改数量 / 删除  
- 结算流程（填写信息 → 生成模拟订单）

- Browse product catalog and product details  
- Add to cart / update quantity / remove  
- Checkout flow (form → simulated order)

---

### 👤 用户系统 | User System
- 登录 / 注册（模拟）  
- 登录状态本地持久化  

- Simulated login & registration  
- Session stored locally

---

### ⚙️ 兼容性检查 | Compatibility Check
- 根据 CPU、主板、电源、显卡等参数  
  提示潜在兼容问题（不强制阻止下单）

- Compatibility tips based on hardware parameters  
  (warnings only — purchasing is still allowed)

---

### 💳 支付（模拟） | Payment (Simulation)
- 填写卡信息  
- 不会产生真实扣款，只更新订单状态  

- Enter card details (simulation)  
- No real payment — only updates order state

---

## ▶️ 本地运行 | Run Locally

```bash
npm install
npm run dev

Open in your browser:
http://localhost:3000

打开浏览器访问：
http://localhost:3000
```

---

## 🔐 API 认证测试 | API Authentication Testing

### `/api/orders` 接口测试

本项目的 API 路由使用 **Bearer Token** 进行身份认证，不再依赖 cookies。

#### 测试步骤：

1. **在浏览器中登录**（确保 Supabase session 存在）

2. **打开浏览器 Console（F12）**，运行以下代码：

```javascript
// 获取当前 session
const { data } = await supabase.auth.getSession();

// 如果未登录，先登录
if (!data.session) {
  console.error('请先登录');
} else {
  // 测试创建订单
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${data.session.access_token}`
    },
    body: JSON.stringify({
      items: [
        { product_id: "test-product-1", quantity: 2, price_each: 99.99 },
        { product_id: "test-product-2", quantity: 1, price_each: 199.99 }
      ]
    })
  });

  const result = await response.json();
  console.log('订单创建结果:', result);
}
```

#### 期望结果：

- ✅ **成功**：返回 `{ success: true, order_id: "...", status: "pending" }`
- ❌ **失败（未提供 token）**：返回 `401 { success: false, message: "缺少认证 token" }`
- ❌ **失败（无效 token）**：返回 `401 { success: false, message: "无效 token" }`

#### 认证机制说明：

- **前端**：使用 `@supabase/supabase-js` 客户端管理 session（存储在浏览器）
- **后端 API**：从请求头 `Authorization: Bearer <token>` 读取 access_token
- **服务器端**：通过 `supabase.auth.setSession()` 恢复用户会话

---
