# DIY 电脑装机电商平台（前端）  
# DIY PC Builder E-Commerce Platform (Frontend)

## 📝 项目简介 | Project Overview
这是一个用于在线选择与配置电脑配件的 DIY 装机电商平台（前端项目）。  
用户可以浏览商品、收藏配件、加入购物车、进行模拟结算，并获得基础的兼容性提示。

This is a frontend project for a DIY PC builder e-commerce platform.  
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
