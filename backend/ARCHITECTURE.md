# Backend 中枢服务 - 架构说明

## 系统级补足说明

本服务是对现有 Next.js + Supabase 项目的**系统级补足**，用于解决【定时 + 状态行为无法自动发生】的问题。

## 架构边界

### ✅ Backend 服务职责（唯一控制者）

**Backend 服务是商品状态自动转换的唯一控制者：**

1. **定时扫描**
   - 每 1 分钟执行一次
   - 扫描 `products` 和 `super_deal_products` 表
   - 查询条件：`status = 'SCHEDULED' AND scheduled_at <= NOW()`

2. **状态转换**
   - `SCHEDULED` → `ON_SALE`（当 `stock > 0`）
   - `SCHEDULED` → `SOLD_OUT`（当 `stock <= 0`）
   - 清空 `scheduled_at` 字段

3. **权限**
   - 使用 Supabase Service Role Key
   - 绕过 RLS（Row Level Security）
   - 具有完全数据库访问权限

### ✅ 前端职责（只读 + 手动设置）

**前端不执行任何自动状态转换逻辑：**

1. **只读状态**
   - 前端只读取和显示商品状态
   - 通过 `getDerivedStatus()` 计算派生状态（仅用于显示）
   - 不修改数据库中的 `status` 字段

2. **管理员手动设置**
   - 管理员可以通过后台界面手动设置商品状态
   - 包括设置 `SCHEDULED` 状态和 `scheduled_at` 时间
   - 这些操作通过 API 路由（`/api/admin/products/[id]` 和 `/api/admin/deals/[id]`）执行

3. **无自动转换**
   - 前端代码中**不存在**任何自动将 `SCHEDULED` → `ON_SALE` 的逻辑
   - 前端代码中**不存在**任何基于 `scheduled_at` 时间自动转换的逻辑

### ✅ Supabase 职责（数据库 + RLS）

**Supabase 只作为数据存储和权限控制：**

1. **数据库函数**
   - `process_scheduled_products()` - 处理 `products` 表
   - `process_scheduled_super_deals(job_run_id)` - 处理 `super_deal_products` 表（带审计）
   - 这些函数由 Backend 服务调用，不在前端执行

2. **RLS（Row Level Security）**
   - 继续生效，保护数据安全
   - Backend 使用 Service Role Key 绕过 RLS
   - 前端通过 API 路由（使用 Service Role Key）执行管理员操作

3. **触发器**
   - 数据库触发器只处理库存变化导致的状态转换（如 `ON_SALE` + `stock=0` → `SOLD_OUT`）
   - **不处理** `SCHEDULED` → `ON_SALE` 的转换（这由 Backend 服务负责）

## 状态流转图

```
┌─────────────────────────────────────────────────────────────┐
│  管理员操作（前端 + API）                                      │
│  - 设置 status = 'SCHEDULED'                                │
│  - 设置 scheduled_at = <未来时间>                             │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Supabase 数据库                                             │
│  - status = 'SCHEDULED'                                      │
│  - scheduled_at = <未来时间>                                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ 定时扫描（每 1 分钟）
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Backend 服务（唯一控制者）                                    │
│  - 查询：status = 'SCHEDULED' AND scheduled_at <= NOW()    │
│  - 转换：SCHEDULED → ON_SALE（stock > 0）                    │
│         SCHEDULED → SOLD_OUT（stock <= 0）                   │
│  - 清空：scheduled_at = NULL                                 │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Supabase 数据库（更新后）                                    │
│  - status = 'ON_SALE' 或 'SOLD_OUT'                          │
│  - scheduled_at = NULL                                       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ 前端读取（只读）
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  前端显示                                                     │
│  - 读取 status 字段                                         │
│  - 通过 getDerivedStatus() 计算派生状态（仅显示）              │
│  - 不执行任何自动转换逻辑                                     │
└─────────────────────────────────────────────────────────────┘
```

## 最终确认

### 问题 1：商品状态是否已经完全由 Backend 控制？

**答案：是**

- ✅ Backend 服务是**唯一**执行 `SCHEDULED` → `ON_SALE` 自动转换的服务
- ✅ 前端不执行任何自动状态转换逻辑
- ✅ 数据库触发器不处理 `SCHEDULED` → `ON_SALE` 的转换
- ✅ 所有"自动发生"的状态转换只发生在 Backend 服务中

### 问题 2：前端是否还存在任何"自动行为逻辑"？

**答案：否**

- ✅ 前端代码中**不存在**任何自动将 `SCHEDULED` → `ON_SALE` 的逻辑
- ✅ 前端代码中**不存在**任何基于 `scheduled_at` 时间自动转换的逻辑
- ✅ 前端只执行：
  - 读取和显示商品状态（只读）
  - 管理员手动设置商品状态（通过 API 路由）
  - 计算派生状态用于显示（`getDerivedStatus()`，不修改数据库）

## 验证方法

### 验证 Backend 服务是否正常工作

1. 启动 Backend 服务：
```bash
cd backend
npm install
npm run dev
```

2. 观察日志输出：
   - 每 1 分钟应该看到任务执行日志
   - 如果有符合条件的商品，会显示更新记录数

3. 测试步骤：
   - 在数据库中手动设置一个商品：`status = 'SCHEDULED'`, `scheduled_at = NOW() - INTERVAL '1 minute'`
   - 等待 1 分钟，观察日志是否显示更新了该商品
   - 检查数据库中该商品的 `status` 是否已变为 `ON_SALE` 或 `SOLD_OUT`

### 验证前端无自动转换逻辑

1. 搜索前端代码：
```bash
# 搜索是否有自动转换逻辑
grep -r "SCHEDULED.*ON_SALE" app/
grep -r "scheduled_at.*NOW" app/
grep -r "process_scheduled" app/
```

2. 确认结果：
   - 应该只找到状态枚举定义和显示逻辑
   - 不应该找到任何自动转换的代码

## 注意事项

⚠️ **重要：**

1. **Backend 服务必须常驻运行**
   - 如果服务停止，定时任务不会执行
   - 建议使用 PM2 或 systemd 管理进程

2. **Service Role Key 安全**
   - Service Role Key 具有完全数据库访问权限
   - 不要将 `.env` 文件提交到代码仓库
   - 生产环境使用环境变量或密钥管理服务

3. **数据库函数依赖**
   - Backend 服务依赖数据库函数 `process_scheduled_products()` 和 `process_scheduled_super_deals()`
   - 确保这些函数已正确创建（见 migrations 目录）
