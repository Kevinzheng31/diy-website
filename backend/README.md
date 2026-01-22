# Backend 中枢服务

## 功能说明

这是一个独立的 Node.js 后端服务，专门负责处理商品状态的自动转换。

**核心职责：**
- 定时扫描 Supabase 数据库中的商品表
- 将满足条件的商品状态从 `SCHEDULED` → `ON_SALE`（或 `SOLD_OUT`）
- 所有"自动发生"的状态转换只在此服务中执行

**架构边界：**
- ✅ 只使用 Supabase Service Role Key（绕过 RLS）
- ✅ 前端只读状态结果，不执行任何自动转换逻辑
- ✅ 所有定时行为只在此服务中发生

## 环境要求

- Node.js >= 18
- 已配置 Supabase 项目

## 安装

```bash
cd backend
npm install
```

## 配置

1. 复制环境变量模板：
```bash
cp .env.example .env
```

2. 编辑 `.env` 文件，填入你的 Supabase 配置：
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

**获取 Service Role Key：**
- Supabase Dashboard → Settings → API
- 找到 "service_role" key（⚠️ 保密，不要提交到代码仓库）

## 运行

### 开发模式（自动重启）
```bash
npm run dev
```

### 生产模式
```bash
# 1. 构建
npm run build

# 2. 运行
npm start
```

## 定时任务

- **执行频率：** 每 1 分钟执行一次
- **处理逻辑：**
  1. 扫描 `products` 表：`status = 'SCHEDULED' AND scheduled_at <= NOW()`
  2. 扫描 `super_deal_products` 表：`status = 'SCHEDULED' AND scheduled_at <= NOW()`
  3. 更新状态：
     - `stock > 0` → `ON_SALE`
     - `stock <= 0` → `SOLD_OUT`
  4. 清空 `scheduled_at` 字段

## 日志输出

服务会输出详细的执行日志：

```
[2024-01-01T12:00:00.000Z] ==========================================
[2024-01-01T12:00:00.000Z] 开始执行定时任务：处理 SCHEDULED → ON_SALE
[2024-01-01T12:00:00.000Z] ==========================================
[2024-01-01T12:00:00.000Z] ✅ products 表: 更新了 5 条记录
[2024-01-01T12:00:00.000Z] ✅ super_deal_products 表: 更新了 2 条记录
[2024-01-01T12:00:00.000Z] 📋 处理的商品详情:
[2024-01-01T12:00:00.000Z]   - 商品 ID: xxx, 状态: SCHEDULED → ON_SALE, 库存: 10
[2024-01-01T12:00:00.000Z] ==========================================
[2024-01-01T12:00:00.000Z] ✅ 任务完成: 共更新 7 条记录 (耗时 150ms)
[2024-01-01T12:00:00.000Z] ==========================================
```

## 部署建议

### 本地开发
- 使用 `npm run dev` 启动，支持热重载

### 生产环境
- 使用 PM2 或 systemd 管理进程
- 确保服务常驻运行
- 配置日志轮转

### PM2 示例
```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start dist/index.js --name product-status-backend

# 查看日志
pm2 logs product-status-backend

# 设置开机自启
pm2 startup
pm2 save
```

## 故障排查

### 问题：服务无法连接 Supabase
- 检查 `.env` 文件中的 `SUPABASE_URL` 和 `SUPABASE_SERVICE_ROLE_KEY` 是否正确
- 确认网络连接正常

### 问题：定时任务不执行
- 检查服务是否正常运行
- 查看日志输出是否有错误信息

### 问题：状态未更新
- 检查数据库中是否有 `status = 'SCHEDULED' AND scheduled_at <= NOW()` 的记录
- 查看日志确认任务是否正常执行

## 注意事项

⚠️ **重要：**
- Service Role Key 具有完全数据库访问权限，请妥善保管
- 不要将 `.env` 文件提交到代码仓库
- 确保服务常驻运行，否则定时任务不会执行
