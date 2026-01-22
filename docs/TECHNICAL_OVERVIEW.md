# 技术概览文档 - PC DIY 电商平台

**生成时间**: 2024  
**项目类型**: Next.js 14 (App Router) + Supabase 电商平台  
**文档版本**: 1.0

---

## 1. 技术栈与版本

### 1.1 核心技术

- **前端框架**: Next.js 14.2.5 (App Router)
- **语言**: TypeScript 5.5.3
- **UI 框架**: React 18.3.1
- **样式**: Tailwind CSS 3.4.4
- **后端**: Supabase (PostgreSQL + Auth + Storage + Edge Functions)
- **状态管理**: React Context API + localStorage
- **部署**: Vercel（推断）

### 1.2 关键依赖

**生产依赖**:
- `next`: ^14.2.5
- `react`: ^18.3.1
- `react-dom`: ^18.3.1
- `@supabase/supabase-js`: ^2.39.0
- `@supabase/auth-helpers-nextjs`: 0.9.0

**开发依赖**:
- `typescript`: ^5.5.3
- `tailwindcss`: ^3.4.4
- `eslint`: ^8.57.0

### 1.3 部署方式

**部署平台**: Vercel（推断）

**环境变量**:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase 项目 URL（前端可见）
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase 匿名密钥（前端可见）
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase 服务角色密钥（仅服务端，用于绕过 RLS）
- `CRON_SECRET` - Edge Function 调度密钥（仅 Edge Function 环境）

---

## 2. 目录结构说明

```
diy-website-1/
├── app/                          # Next.js App Router 路由
│   ├── admin/                   # 管理员后台（路由组）
│   │   ├── (auth)/              # 认证相关页面
│   │   ├── (protected)/          # 受保护的管理页面
│   │   │   ├── super-deals/     # 超级特惠管理页面
│   │   │   │   └── page.tsx     # 超级特惠商品管理界面
│   │   │   └── products/        # 商品管理页面
│   │   └── layout.tsx            # 管理员布局
│   ├── api/                     # API 路由
│   │   ├── admin/                # 管理员 API
│   │   │   ├── deals/           # 超级特惠商品管理 API
│   │   │   │   ├── route.ts     # GET/POST /api/admin/deals
│   │   │   │   └── [id]/route.ts # PATCH/DELETE /api/admin/deals/[id]
│   │   │   └── ...
│   │   ├── deals/               # 公共超级特惠 API
│   │   │   └── route.ts         # GET /api/deals（前端使用）
│   │   └── ...
│   ├── deals/                   # 特惠商品展示页面
│   │   └── page.tsx             # 前端特惠商品列表
│   └── ...
├── components/                  # React 组件
│   ├── ProductCard/            # 商品卡片组件
│   │   └── index.tsx           # 支持 status/scheduled_at 显示
│   ├── ProductDetail/          # 商品详情组件
│   └── ...
├── lib/                        # 工具库
│   ├── supabase/               # Supabase 相关
│   │   └── adminAuth.ts        # 管理员权限验证
│   ├── supabaseClient.ts       # 客户端 Supabase（使用 anon key）
│   └── supabaseServer.ts       # 服务端 Supabase（使用 anon key）
├── migrations/                 # 数据库迁移文件
│   ├── 036_create_super_deal_products_table.sql  # 创建 super_deal_products 表
│   ├── 048_unify_product_status_enum_to_on_sale_off_sale_sold_out_scheduled.sql  # 统一状态枚举
│   ├── 051_fix_super_deal_products_rls_for_status.sql  # 修复 RLS 策略
│   ├── 052_create_scheduled_transition_audit.sql  # 创建审计表（新增）
│   └── 053_process_scheduled_super_deals.sql  # 创建定时处理函数（新增）
├── supabase/                   # Supabase 配置
│   ├── functions/              # Edge Functions
│   │   └── process-scheduled-products/  # 定时上架处理函数（新增）
│   │       └── index.ts        # Edge Function 入口
│   └── sql/                    # SQL 脚本
│       └── rollback_last_run.sql  # 回滚脚本（新增）
├── tools/                      # 工具脚本
│   └── test_scheduled_products.mjs  # 测试脚本（新增）
├── store/                      # 状态管理（Context API）
├── utils/                      # 工具函数
│   └── productAvailability.ts  # 商品状态计算逻辑
└── types/                      # TypeScript 类型定义
```

---

## 3. 认证与权限

### 3.1 Supabase Auth

**认证方式**: Supabase Auth（基于 JWT）

**客户端认证**:
- 文件: `lib/supabaseClient.ts`
- 使用: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- 用途: 前端用户登录、会话管理

**服务端认证**:
- 文件: `lib/supabaseServer.ts`
- 使用: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- 用途: API 路由中的用户身份验证

**管理员权限验证**:
- 文件: `lib/supabase/adminAuth.ts`
- 函数: `verifyAdminUser(request: NextRequest)`
- 逻辑: 验证 JWT Token，查询 `profiles.is_admin` 字段

### 3.2 RLS 策略位置

**RLS 策略文件**:
- `migrations/037_setup_super_deal_products_rls.sql` - 初始 RLS 策略
- `migrations/051_fix_super_deal_products_rls_for_status.sql` - 修复后的 RLS 策略

**关键策略**:
- **公共查询策略**: `"Public can view active super deal products"`
  - 允许: `status IN ('ON_SALE', 'SOLD_OUT', 'SCHEDULED')`
  - 禁止: `status = 'OFF_SALE'`
  - 角色: `anon, authenticated, public`

- **管理员策略**: `"Admins can view all super deal products"`
  - 允许: 所有状态（包括 `OFF_SALE`）
  - 角色: 管理员（通过 `profiles.is_admin = true` 判断）

### 3.3 anon/service_role 使用边界

**anon key 使用场景**:
- 前端客户端: `lib/supabaseClient.ts`
- API 路由（公共接口）: `app/api/deals/route.ts`
- 服务端组件: `lib/supabaseServer.ts`
- **限制**: 受 RLS 策略约束，只能查询允许的数据

**service_role key 使用场景**:
- 管理员 API: `app/api/admin/deals/route.ts`
- Edge Function: `supabase/functions/process-scheduled-products/index.ts`
- **限制**: 绕过 RLS，但**仅存在于服务端环境变量**，绝不暴露给前端

---

## 4. 数据访问路径

### 4.1 前端 -> API Route -> Supabase

**公共接口（前端使用）**:
```
前端组件
  ↓ fetch('/api/deals')
app/api/deals/route.ts
  ↓ createClient(url, anon_key)
Supabase (anon key + RLS)
  ↓ SELECT FROM super_deal_products WHERE status != 'OFF_SALE'
返回数据
```

**管理员接口**:
```
管理员页面
  ↓ fetch('/api/admin/deals', { headers: { Authorization: Bearer token } })
app/api/admin/deals/route.ts
  ↓ verifyAdminUser(request)
  ↓ createClient(url, service_role_key)
Supabase (service_role key，绕过 RLS)
  ↓ SELECT * FROM super_deal_products
返回数据
```

### 4.2 Edge Function -> Supabase

**定时上架处理**:
```
Supabase Function Schedule (Cron)
  ↓ HTTP POST to Edge Function (with x-cron-secret header)
supabase/functions/process-scheduled-products/index.ts
  ↓ createClient(url, service_role_key)
  ↓ SELECT process_scheduled_super_deals(job_run_id)
PostgreSQL Function
  ↓ UPDATE super_deal_products SET status='ON_SALE', scheduled_at=NULL
  ↓ INSERT INTO scheduled_status_transitions (审计记录)
返回结果
```

---

## 5. super_deal_products 相关代码入口

### 5.1 数据表定义

**表结构**:
- 迁移文件: `migrations/036_create_super_deal_products_table.sql`
- 表名: `super_deal_products`
- 关键字段:
  - `id` (UUID, PK)
  - `title` (TEXT)
  - `status` (TEXT, CHECK: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED')
  - `scheduled_at` (TIMESTAMPTZ, 定时上架时间)
  - `stock` (INTEGER)
  - `original_price`, `deal_price`, `discount_percent`
  - `order_index` (INTEGER, 排序)

**状态枚举统一**:
- 迁移文件: `migrations/048_unify_product_status_enum_to_on_sale_off_sale_sold_out_scheduled.sql`
- 统一了 `products` 和 `super_deal_products` 的状态字段

**RLS 策略**:
- 迁移文件: `migrations/051_fix_super_deal_products_rls_for_status.sql`
- 公共用户只能查看 `ON_SALE`, `SOLD_OUT`, `SCHEDULED`
- 管理员可以查看所有状态

### 5.2 API 路由

**公共 API**:
- 文件: `app/api/deals/route.ts`
- 路由: `GET /api/deals`
- 权限: 公开（使用 anon key）
- 逻辑: 查询 `super_deal_products`，过滤 `OFF_SALE`，返回 `ON_SALE`, `SOLD_OUT`, `SCHEDULED`

**管理员 API**:
- 文件: `app/api/admin/deals/route.ts`
- 路由: `GET /api/admin/deals`, `POST /api/admin/deals`
- 权限: 管理员（使用 service_role key）
- 逻辑: 查询/创建/更新所有状态的商品

- 文件: `app/api/admin/deals/[id]/route.ts`
- 路由: `PATCH /api/admin/deals/[id]`, `DELETE /api/admin/deals/[id]`
- 权限: 管理员
- 逻辑: 更新/删除商品（包括状态和 `scheduled_at`）

### 5.3 管理员后台页面

**页面文件**: `app/admin/(protected)/super-deals/page.tsx`

**功能**:
- 列表展示: 显示所有超级特惠商品（包括 `OFF_SALE`）
- 状态管理: 支持切换 `ON_SALE`, `OFF_SALE`, `SOLD_OUT`, `SCHEDULED`
- 定时上架: 当选择 `SCHEDULED` 时，必须填写 `scheduled_at`
- 创建/编辑: 支持创建和编辑商品，包括状态和定时上架时间

**状态切换逻辑**:
```typescript
// 快速切换状态
handleStatusChange(deal, newStatus, scheduledAt?)
  ↓
PATCH /api/admin/deals/[id]
  ↓
更新 status 和 scheduled_at（仅 SCHEDULED 时设置）
```

### 5.4 前端展示逻辑

**ProductCard 组件**:
- 文件: `components/ProductCard/index.tsx`
- 支持状态:
  - `ON_SALE`: 正常显示，可购买
  - `SOLD_OUT`: 显示"已售空"，禁用购买
  - `SCHEDULED`: 显示"即将上架"和 `scheduled_at`，禁用购买
  - `OFF_SALE`: 不显示（API 已过滤）

**状态计算**:
- 文件: `utils/productAvailability.ts`
- 函数: `getDerivedStatus({ status, stock, scheduled_at })`
- 逻辑: 根据 `status`, `stock`, `scheduled_at` 计算最终显示状态

**特惠商品页面**:
- 文件: `app/deals/page.tsx`
- 数据源: `GET /api/deals`
- 展示: 使用 `ProductCard` 组件展示商品

---

## 6. 当前"定时上架"缺失的原因

### 6.1 现状分析

**已有功能**:
- ✅ 数据库字段: `super_deal_products.scheduled_at` 已存在
- ✅ 状态枚举: `SCHEDULED` 状态已支持
- ✅ 前端展示: `ProductCard` 已支持显示 `SCHEDULED` 状态
- ✅ 管理员界面: 可以设置 `SCHEDULED` 状态和 `scheduled_at` 时间

**缺失功能**:
- ❌ **自动调度**: 没有 cron/job/edge function 调度链路
- ❌ **自动转换**: `SCHEDULED` 到点后不会自动切换为 `ON_SALE`
- ❌ **审计记录**: 没有记录状态转换的审计日志
- ❌ **回滚能力**: 无法回滚错误的状态转换

### 6.2 系统里没有 cron/job/edge function 调度链路

**问题根源**:
1. **数据库函数存在但未调用**:
   - `process_scheduled_products()` 函数已存在于 `migrations/048_unify_product_status_enum_to_on_sale_off_sale_sold_out_scheduled.sql`
   - 但该函数需要外部定时调用，系统里没有调度机制

2. **没有 Edge Function**:
   - 项目中没有 `supabase/functions/` 目录
   - 没有 Edge Function 来调用数据库函数

3. **没有 Function Schedule**:
   - Supabase 的 Function Schedule（Cron）未配置
   - 没有定时触发机制

**解决方案**（本次实现）:
1. ✅ 创建 Edge Function: `supabase/functions/process-scheduled-products/index.ts`
2. ✅ 创建数据库函数: `process_scheduled_super_deals(job_run_id)`（带审计）
3. ✅ 创建审计表: `scheduled_status_transitions`
4. ✅ 配置 Function Schedule: 每 1 分钟执行一次
5. ✅ 创建回滚脚本: `supabase/sql/rollback_last_run.sql`

---

## 7. 定时上架机制实现架构

### 7.1 数据流

```
管理员设置 SCHEDULED 状态
  ↓
super_deal_products.status = 'SCHEDULED'
super_deal_products.scheduled_at = '2024-01-01 10:00:00'
  ↓
[等待到点]
  ↓
Supabase Function Schedule (Cron: * * * * *)
  ↓
HTTP POST to Edge Function (with x-cron-secret)
  ↓
Edge Function: process-scheduled-products
  ↓
调用 PostgreSQL 函数: process_scheduled_super_deals(job_run_id)
  ↓
数据库函数执行:
  1. 查找 status='SCHEDULED' AND scheduled_at <= now() 的记录
  2. 写入审计表: scheduled_status_transitions
  3. 更新状态: status='ON_SALE', scheduled_at=NULL
  ↓
返回更新行数
  ↓
Edge Function 记录执行结果
```

### 7.2 关键组件

**审计表**: `scheduled_status_transitions`
- 记录每次状态转换
- 字段: `job_run_id`, `row_id`, `from_status`, `to_status`, `scheduled_at`, `executed_at`

**数据库函数**: `process_scheduled_super_deals(job_run_id)`
- 原子操作: 审计 + 更新在同一事务中
- 幂等性: 通过 `job_run_id` 避免重复处理

**Edge Function**: `process-scheduled-products`
- 安全: 校验 `x-cron-secret` header
- 使用: `SUPABASE_SERVICE_ROLE_KEY`（仅服务端环境）

**Function Schedule**: Supabase Cron
- 频率: 每 1 分钟执行一次
- 配置: Dashboard 或 CLI

---

## 8. 相关文件索引

### 8.1 数据库迁移文件

- `migrations/036_create_super_deal_products_table.sql` - 创建表
- `migrations/048_unify_product_status_enum_to_on_sale_off_sale_sold_out_scheduled.sql` - 统一状态枚举
- `migrations/051_fix_super_deal_products_rls_for_status.sql` - 修复 RLS
- `migrations/052_create_scheduled_transition_audit.sql` - **新增**：审计表
- `migrations/053_process_scheduled_super_deals.sql` - **新增**：处理函数

### 8.2 API 路由

- `app/api/deals/route.ts` - 公共接口
- `app/api/admin/deals/route.ts` - 管理员列表/创建
- `app/api/admin/deals/[id]/route.ts` - 管理员更新/删除

### 8.3 前端组件

- `app/admin/(protected)/super-deals/page.tsx` - 管理员界面
- `app/deals/page.tsx` - 前端特惠商品页面
- `components/ProductCard/index.tsx` - 商品卡片
- `utils/productAvailability.ts` - 状态计算逻辑

### 8.4 Edge Function（新增）

- `supabase/functions/process-scheduled-products/index.ts` - 定时处理函数

### 8.5 工具脚本（新增）

- `tools/test_scheduled_products.mjs` - 测试脚本
- `supabase/sql/rollback_last_run.sql` - 回滚脚本

---

## 9. 时区说明

**数据库时区**:
- 所有时间字段使用 `TIMESTAMPTZ`（带时区的时间戳）
- 比较使用 `NOW()`（数据库服务器时区）

**Edge Function 时区**:
- 使用 UTC 时区（Supabase Edge Functions 默认）

**前端时区**:
- 使用浏览器本地时区显示

**建议**:
- 统一使用 `TIMESTAMPTZ` 存储
- 前端显示时转换为用户本地时区
- 定时任务使用 UTC 时区比较

---

## 10. 安全注意事项

1. **service_role key 安全**:
   - 仅存在于服务端环境变量
   - 绝不暴露给前端
   - Edge Function 使用环境变量注入

2. **CRON_SECRET 安全**:
   - 仅存在于 Edge Function 环境变量
   - 用于验证调度请求来源
   - 建议使用强随机字符串

3. **RLS 策略**:
   - 公共接口使用 anon key + RLS
   - 管理员接口使用 service_role key（绕过 RLS）
   - Edge Function 使用 service_role key（绕过 RLS）

---

**文档维护**: 本文档应与代码同步更新，特别是新增迁移文件和 Edge Function 时。
