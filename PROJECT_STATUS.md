# DIY 电脑商城项目 - 技术现状文档

> **生成时间**: 2024  
> **目标**: 帮助后续 AI（包括 ChatGPT）快速理解项目当前状态，避免重新摸索

---

## 一、项目整体结构

### 技术栈

- **前端框架**: Next.js 14.2.5（App Router）
- **语言**: TypeScript 5.5.3
- **样式**: Tailwind CSS 3.4.4
- **后端/数据库**: Supabase（PostgreSQL + Auth + RLS）
- **状态管理**: React Context API + localStorage（客户端状态持久化）

### 目录结构（关键模块）

```
diy-website/
├── app/                    # Next.js App Router 路由
│   ├── admin/              # 管理后台
│   │   ├── (auth)/         # 认证路由组
│   │   │   └── login/      # 管理员登录页
│   │   └── (protected)/    # 受保护路由组（需要管理员权限）
│   │       ├── layout.tsx  # 权限检查布局（检查 profiles.admin）
│   │       ├── page.tsx    # 后台首页（统计面板）
│   │       └── products/   # 商品管理
│   ├── api/                # API 路由（Next.js Server API）
│   │   ├── products/       # 商品 API
│   │   └── categories/     # 分类 API
│   ├── checkout/           # 结算流程
│   ├── products/           # 商品展示页
│   └── orders/             # 订单查看页（仅前端）
├── components/             # React 组件
├── lib/                    # 工具库
│   ├── supabaseClient.ts   # 客户端 Supabase（浏览器）
│   └── supabaseServer.ts   # 服务端 Supabase（API 路由）
├── migrations/             # 数据库迁移脚本（SQL）
│   ├── 001_add_deal_fields.sql
│   ├── 002_create_products_table.sql
│   ├── 003_insert_categories.sql
│   ├── 004_add_category_id_to_products.sql
│   └── 006_check_categories_rls.sql
├── store/                  # 状态管理（Context + localStorage）
│   ├── authStore.tsx       # 用户认证（前端 localStorage）
│   ├── cartStore.tsx       # 购物车（前端 localStorage）
│   └── orderStore.tsx      # 订单（前端 localStorage）
└── types/                  # TypeScript 类型定义
```

### 环境变量（需在 `.env.local` 配置）

```env
NEXT_PUBLIC_SUPABASE_URL=<your-supabase-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

**说明**:
- 使用 `NEXT_PUBLIC_` 前缀，变量会在客户端和服务端都可用
- `.env.local` 不应提交到 Git（已在 `.gitignore` 中）
- 当前未发现其他环境变量需求

---

## 二、数据库 & 权限

### 1. 当前存在的表

#### ✅ `products` 表（已创建，有迁移脚本）

**字段列表**（基于 `migrations/002_create_products_table.sql`）:
- `id` UUID PRIMARY KEY
- `name` TEXT NOT NULL
- `description` TEXT
- `category_id` UUID（外键，关联 `categories.id`，可为 NULL）
- `brand` TEXT（可选，代码中有使用但迁移脚本中未显式创建）
- `price_original` NUMERIC(10, 2)
- `price_current` NUMERIC(10, 2)
- `stock` INTEGER DEFAULT 0
- `status` TEXT NOT NULL DEFAULT 'active'（CHECK: 'active' | 'hidden'）
- `image_url` TEXT
- `specs` JSONB
- `created_at` TIMESTAMP WITH TIME ZONE DEFAULT NOW()
- `updated_at` TIMESTAMP WITH TIME ZONE（自动更新 trigger）

**额外字段**（`migrations/001_add_deal_fields.sql`）:
- `is_deal` BOOLEAN DEFAULT false
- `condition` TEXT DEFAULT 'new'（CHECK: 'used' | 'like_new' | 'new'）
- `condition_note` TEXT

**索引**:
- `idx_products_category`（category 字段，但该字段已删除）
- `idx_products_status`
- `idx_products_created_at`
- `idx_products_category_id`（外键索引）

**RLS 状态**: ⚠️ **未在迁移脚本中明确创建策略**
- 迁移脚本中未创建 RLS 策略
- 代码注释中提及需要 RLS，但实际策略未知
- **风险**: 如果没有策略，表可能完全开放或完全关闭

#### ✅ `categories` 表（已创建，有迁移脚本）

**字段列表**（基于 `migrations/003_insert_categories.sql` 推断）:
- `id` UUID PRIMARY KEY
- `name` TEXT NOT NULL
- `slug` TEXT（代码中有使用，但迁移脚本中未显式创建）
- `created_at` TIMESTAMP WITH TIME ZONE

**RLS 状态**: ✅ **有策略脚本**
- 迁移脚本 `006_check_categories_rls.sql` 创建了 SELECT 策略
- 策略名称: `"允许匿名用户读取 categories"`
- 策略类型: SELECT，允许 `anon`, `authenticated`, `public`

#### ⚠️ `profiles` 表（代码中使用，但无创建脚本）

**代码依赖**:
- `app/admin/(protected)/layout.tsx` 查询 `profiles.admin` 字段
- `app/admin/(auth)/login/page.tsx` 查询 `profiles.admin` 字段

**预期字段**（根据代码推断）:
- `id` UUID（关联 `auth.users.id`）
- `admin` BOOLEAN（用于权限判断）

**状态**: ❌ **无迁移脚本，表结构未知**
- **风险**: 如果表不存在，管理后台无法工作
- **风险**: 如果表存在但无 RLS 策略，可能存在权限问题

#### ❌ `orders` 表（不存在）

**现状**: 
- 订单数据存储在客户端 `localStorage`（`store/orderStore.tsx`）
- 无数据库表
- 无迁移脚本

**风险**: 
- 订单数据无法持久化（清除浏览器数据即丢失）
- 无法跨设备访问
- 无法进行数据分析
- 无法实现订单管理功能

### 2. 迁移脚本管理

**迁移脚本位置**: `migrations/` 目录

**迁移脚本列表**:
1. `001_add_deal_fields.sql` - 添加特惠相关字段
2. `002_create_products_table.sql` - 创建 products 表
3. `003_insert_categories.sql` - 插入分类数据（13个分类）
4. `004_add_category_id_to_products.sql` - 添加外键关系
5. `005_verify_category_id_fkey.sql` - 验证外键（文件存在但内容未读取）
6. `006_check_categories_rls.sql` - 检查并创建 categories RLS 策略

**迁移方式**（根据 `migrations/README.md`）:
- ⚠️ **手动执行**：需要在 Supabase Dashboard 的 SQL Editor 中手动复制粘贴执行
- ❌ **未使用 Supabase CLI**：没有版本控制，无法自动追踪已执行的迁移
- **风险**: 
  - 无法追踪哪些迁移已执行
  - 无法回滚
  - 团队成员可能执行不一致

### 3. RLS（Row Level Security）现状

#### ✅ `categories` 表
- RLS 已启用
- 策略: 允许匿名用户 SELECT
- 策略文件: `migrations/006_check_categories_rls.sql`

#### ⚠️ `products` 表
- **状态未知**: 迁移脚本中未创建策略
- 代码注释提及需要 RLS，但实际策略未知
- **风险**: 
  - 如果未启用 RLS：所有数据完全暴露
  - 如果启用但无策略：所有操作被拒绝
  - 如果策略不正确：可能导致数据泄露或功能异常

#### ❌ `profiles` 表
- **状态未知**: 表可能不存在，RLS 策略未知
- **风险**: 如果表存在但无 RLS，管理员权限字段可能被任意修改

#### 管理员权限判断逻辑

**实现位置**: `app/admin/(protected)/layout.tsx`

**逻辑流程**:
1. 检查 `sessionStorage.getItem('adminVerified')`（会话级保护）
2. 检查 Supabase Auth Session
3. 查询 `profiles` 表的 `admin` 字段
4. 如果 `profile.admin === true`，允许访问

**权限区分**:
- **普通用户**: 无法访问 `/admin/*` 路由（会被重定向到 `/admin/login`）
- **管理员**: `profiles.admin === true` 的用户可以访问

**风险**:
- 如果 `profiles` 表不存在，管理后台完全无法使用
- 如果 RLS 策略不当，可能允许未授权用户修改 `admin` 字段

---

## 三、商品系统（当前真实能力）

### ✅ 商品创建（已完成）

**实现位置**: 
- API 层: `lib/supabase/products.ts` - `createProduct()`
- UI 层: `app/admin/(protected)/products/new/page.tsx`

**可编辑字段**:
- ✅ 商品名称（必填）
- ✅ 商品描述（可选）
- ✅ 分类（必填，通过 `category_id` 下拉选择）
- ✅ 原价（可选）
- ✅ 当前价格（必填）
- ✅ 库存（必填）
- ✅ 状态（必填，'active' | 'hidden'）

**不可编辑字段**（代码中设为 null）:
- ❌ `image_url`（代码中写死为 `null`）
- ❌ `specs`（代码中写死为 `null`）
- ❌ `brand`（创建表单中不存在，但数据库字段存在）

### ✅ 商品编辑（已完成）

**实现位置**: 
- API 层: `lib/supabase/products.ts` - `updateProduct()`
- UI 层: `app/admin/(protected)/products/edit/[id]/page.tsx`

**可编辑字段**（与创建相同，额外支持）:
- ✅ 品牌（可选）
- ✅ 状态支持 'disabled'（创建时只支持 'active' | 'hidden'）

### ✅ 商品删除（已完成）

**实现位置**: 
- API 层: `lib/supabase/products.ts` - `deleteProduct()`
- UI 层: `app/admin/(protected)/products/page.tsx` - `handleDelete()`

### ✅ 商品列表（已完成）

**实现位置**: 
- API 层: `lib/supabase/products.ts` - `getProducts()`
- UI 层: `app/admin/(protected)/products/page.tsx`

**功能**:
- ✅ 分页（每页 10 条）
- ✅ 搜索（按商品名称模糊匹配）
- ✅ 显示商品基本信息（名称、分类、价格、库存、状态）

### ⚠️ 商品状态管理（半完成）

**当前状态值**:
- `'active'` - 上架
- `'hidden'` - 隐藏
- `'disabled'` - 禁用（仅在编辑时可选，创建时不可选）

**问题**:
- 创建和编辑的状态选项不一致
- 数据库约束只允许 'active' | 'hidden'（基于迁移脚本），但编辑时支持 'disabled'

### ❌ 商品参数结构化（未完成）

**数据库字段**: `specs JSONB`（存在）

**前端实现**: 
- ❌ 创建/编辑表单中没有 `specs` 编辑器
- ❌ 代码中创建/编辑时 `specs` 写死为 `null`
- ✅ 详情页可以显示 `specs`（如果数据库中有值）

**问题**: 管理员无法通过后台编辑商品规格

### ❌ 多图上传（未完成）

**数据库字段**: `image_url TEXT`（单图）

**前端实现**:
- ❌ 创建/编辑表单中没有图片上传组件
- ❌ 代码中创建时 `image_url` 写死为 `null`
- ✅ 列表和详情页可以显示图片（如果数据库中有值）

**问题**: 
- 管理员无法上传图片
- 只能手动在数据库中填入图片 URL

### ✅ 分类管理（基础完成）

**实现位置**: 
- API: `app/api/categories/route.ts`
- 数据来源: `categories` 表

**功能**:
- ✅ 前端可以读取分类列表
- ✅ 创建/编辑商品时可以选择分类
- ❌ 前端没有分类管理的 CRUD 界面（只能通过数据库管理）

---

## 四、管理后台（真实可用程度）

### 菜单结构

**访问路径**: `/admin`

**当前菜单**:
1. ✅ **首页** (`/admin`) - 统计面板（商品总数、特惠商品数、分类数）
2. ✅ **商品管理** (`/admin/products`) - 商品列表、搜索、分页
3. ✅ **新增商品** (`/admin/products/new`) - 创建商品表单
4. ✅ **编辑商品** (`/admin/products/edit/[id]`) - 编辑商品表单

### 功能状态

| 功能 | 状态 | 说明 |
|------|------|------|
| 商品列表（只读） | ✅ 完成 | 支持搜索、分页 |
| 商品创建 | ✅ 完成 | 基础字段完整，但无图片上传 |
| 商品编辑 | ✅ 完成 | 基础字段完整，但无图片上传 |
| 商品删除 | ✅ 完成 | 有确认提示 |
| 分类管理 | ❌ 未实现 | 无 CRUD 界面 |
| 订单管理 | ❌ 未实现 | 订单存储在 localStorage，无数据库表 |
| 用户管理 | ❌ 未实现 | 无相关界面 |

### 权限区分

**实现方式**: 
- 基于 Supabase Auth + `profiles.admin` 字段
- 使用 `sessionStorage` 实现会话级保护（30分钟无操作超时）

**权限检查位置**: `app/admin/(protected)/layout.tsx`

**问题**:
- ⚠️ `profiles` 表可能不存在（无迁移脚本）
- ⚠️ 如果表不存在，整个管理后台无法使用

### 用户体验评估

**优点**:
- ✅ 界面清晰，基础功能完整
- ✅ 有加载状态和错误提示
- ✅ 有搜索和分页功能

**缺点**:
- ❌ 无法上传图片（需要手动填 URL）
- ❌ 无法编辑商品规格（specs 字段）
- ❌ 无法管理分类（需要在数据库中操作）
- ❌ 无法管理订单（订单在 localStorage）
- ⚠️ 如果 `profiles` 表不存在，整个后台无法使用

**改进方向**:
1. 添加图片上传功能（集成 Supabase Storage 或第三方图床）
2. 添加规格编辑器（JSON 编辑器或表单生成器）
3. 添加分类管理界面
4. 将订单迁移到数据库并添加订单管理界面

---

## 五、订单 & 支付（现状说明）

### ❌ 订单数据库表（不存在）

**当前实现**: 
- 订单数据存储在客户端 `localStorage`
- 存储键: `'diy_orders'`
- 实现位置: `store/orderStore.tsx`

**数据结构**（TypeScript 接口）:
```typescript
interface Order {
  id: string                    // 格式: ORD{timestamp}{random}
  userId: number | null         // 关联用户ID（localStorage 用户系统）
  items: OrderItem[]            // 订单项
  total: number                 // 总金额
  createdAt: string             // ISO 时间戳
  status: OrderStatus           // 'pending' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled'
  shippingInfo: ShippingInfo    // 收货信息
  timeline: TimelineEntry[]     // 状态时间线
  amounts?: OrderAmounts        // 金额明细
  paidAt?: string               // 支付时间
}
```

**问题**:
- ❌ 数据无法持久化（清除浏览器数据即丢失）
- ❌ 无法跨设备访问
- ❌ 无法进行数据分析
- ❌ 无法实现订单管理功能
- ❌ 无法实现订单查询 API

### ✅ 订单创建逻辑（前端完成）

**实现位置**: 
- `store/orderStore.tsx` - `createOrder()`
- `app/checkout/page.tsx` - `handleSubmit()`

**流程**:
1. 用户在结算页填写收货信息
2. 调用 `createOrder()` 生成订单 ID
3. 订单保存到 `localStorage`
4. 跳转到支付页

### ❌ 支付系统（模拟实现）

**实现位置**: 
- `store/orderStore.tsx` - `mockPay()`
- `app/checkout/pay/page.tsx` - `handleSubmit()`

**当前实现**:
- ❌ **完全模拟**：使用 `setTimeout` 模拟 1 秒延迟
- ❌ **无真实支付**: 不调用任何支付 API（Stripe、支付宝、微信等）
- ❌ **无回调校验**: 支付成功后直接更新订单状态，无第三方回调

**支付表单字段**:
- 支付方式（信用卡/PayPal，但都是模拟）
- 持卡人姓名
- 卡号（格式化显示，但无验证）
- 有效期
- CVV
- 账单地址

**问题**:
- ⚠️ **暂不建议上线**: 支付系统完全模拟，无法处理真实交易
- ⚠️ **安全风险**: 支付信息未加密存储（虽然只是模拟）
- ⚠️ **无订单验证**: 支付前后无订单状态验证

---

## 六、n8n 自动化（是否介入？）

### ❌ 未开始

**现状**:
- 代码库中未发现任何 n8n 相关代码
- 未发现 webhook 端点
- 未发现定时任务相关代码
- 未发现自动化流程配置

**结论**: **未开始，需要后续规划**

**可能的用途**（建议）:
1. **订单通知**: 新订单创建时发送邮件/短信通知
2. **库存预警**: 库存低于阈值时发送通知
3. **数据备份**: 定期备份订单数据
4. **营销自动化**: 用户行为触发营销邮件

---

## 七、潜在技术债 & 风险清单

### 🔴 高优先级风险

1. **`profiles` 表缺失**
   - **问题**: 代码依赖 `profiles.admin` 字段，但无创建脚本
   - **影响**: 管理后台完全无法使用
   - **解决**: 创建 `profiles` 表迁移脚本，并设置 RLS 策略

2. **`products` 表 RLS 策略未知**
   - **问题**: 迁移脚本中未创建 RLS 策略
   - **影响**: 数据可能完全暴露或被完全拒绝访问
   - **解决**: 检查当前 RLS 状态，创建适当的策略

3. **订单数据未持久化**
   - **问题**: 订单存储在 `localStorage`，无数据库表
   - **影响**: 数据易丢失，无法跨设备访问，无法分析
   - **解决**: 创建 `orders` 表，迁移数据逻辑到数据库

4. **支付系统完全模拟**
   - **问题**: 无真实支付集成，无回调校验
   - **影响**: 无法处理真实交易
   - **解决**: 集成真实支付网关（Stripe/支付宝/微信），实现回调校验

### 🟡 中优先级风险

5. **迁移脚本未版本化**
   - **问题**: 使用手动执行方式，无法追踪已执行迁移
   - **影响**: 团队成员可能执行不一致，无法回滚
   - **解决**: 使用 Supabase CLI 或迁移工具进行版本控制

6. **商品图片无法上传**
   - **问题**: 创建/编辑商品时 `image_url` 写死为 `null`
   - **影响**: 管理员无法通过后台上传图片
   - **解决**: 集成 Supabase Storage 或第三方图床 API

7. **商品规格无法编辑**
   - **问题**: `specs` 字段在创建/编辑时写死为 `null`
   - **影响**: 管理员无法编辑商品规格
   - **解决**: 添加 JSON 编辑器或表单生成器

8. **两套用户系统未整合**
   - **问题**: 前端用户系统（localStorage）和管理后台用户系统（Supabase Auth）未整合
   - **影响**: 用户体验割裂，数据不一致
   - **解决**: 统一使用 Supabase Auth，移除 localStorage 用户系统

### 🟢 低优先级风险

9. **分类管理无前端界面**
   - **问题**: 分类只能通过数据库管理
   - **影响**: 非技术人员无法管理分类
   - **解决**: 添加分类管理界面

10. **订单状态不一致**
    - **问题**: 创建时状态选项为 'active' | 'hidden'，编辑时支持 'disabled'
    - **影响**: 逻辑不一致，可能导致错误
    - **解决**: 统一状态选项，更新数据库约束

11. **缺少日志/审计**
    - **问题**: 无操作日志记录
    - **影响**: 无法追踪数据变更历史
    - **解决**: 添加审计日志表

12. **缺少错误监控**
    - **问题**: 无错误监控和报警系统
    - **影响**: 生产环境问题无法及时发现
    - **解决**: 集成 Sentry 或其他错误监控工具

---

## 八、建议的下一步路线（分阶段）

### 阶段 1: 数据库规范化 + 安全加固（优先级：🔴 最高）

**目标**: 确保数据库结构完整、安全，管理后台可用

**任务清单**:
1. ✅ 创建 `profiles` 表迁移脚本
   - 字段: `id` UUID (关联 `auth.users.id`), `admin` BOOLEAN
   - 创建 RLS 策略（用户只能读取自己的 profile，管理员可以读取所有）
   - 创建触发器自动创建 profile（当用户注册时）

2. ✅ 检查并创建 `products` 表 RLS 策略
   - 匿名用户: SELECT（只读，status = 'active'）
   - 认证用户: SELECT（只读，status = 'active'）
   - 管理员: 全部操作（通过 `profiles.admin` 判断）

3. ✅ 设置 Supabase CLI 或迁移工具
   - 使用 Supabase CLI 管理迁移
   - 或创建迁移追踪表

**预计时间**: 2-3 天

**风险**: 如果 `profiles` 表不存在，管理后台完全无法使用

---

### 阶段 2: 商品系统完善（优先级：🟡 高）

**目标**: 完善商品管理功能，提升管理员体验

**任务清单**:
1. ✅ 添加图片上传功能
   - 集成 Supabase Storage
   - 或集成第三方图床 API（如 Cloudinary）
   - 在创建/编辑表单中添加图片上传组件

2. ✅ 添加规格编辑器
   - 创建 JSON 编辑器组件
   - 或创建表单生成器（根据分类动态生成表单）
   - 在创建/编辑表单中添加规格编辑功能

3. ✅ 统一商品状态选项
   - 更新数据库约束（如果需要支持 'disabled'）
   - 统一创建和编辑表单的状态选项

**预计时间**: 3-5 天

**风险**: 如果图片上传未实现，管理员体验较差

---

### 阶段 3: 订单系统迁移（优先级：🟡 高）

**目标**: 将订单数据迁移到数据库，实现订单管理

**任务清单**:
1. ✅ 创建 `orders` 表迁移脚本
   - 字段: `id`, `user_id`, `status`, `total`, `shipping_info` JSONB, `created_at`, `updated_at`
   - 创建 `order_items` 表（订单项）
   - 创建 RLS 策略（用户只能查看自己的订单，管理员可以查看所有）

2. ✅ 迁移订单创建逻辑
   - 修改 `store/orderStore.tsx`，将创建逻辑改为调用 API
   - 创建 `app/api/orders/route.ts` API 端点
   - 保持前端接口兼容（渐进式迁移）

3. ✅ 添加订单管理界面
   - 创建 `app/admin/(protected)/orders/page.tsx`
   - 支持订单列表、搜索、筛选、状态更新

**预计时间**: 4-6 天

**风险**: 如果订单数据未持久化，用户体验差，数据易丢失

---

### 阶段 4: 支付系统集成（优先级：🟡 中高）

**目标**: 集成真实支付网关，实现真实交易处理

**任务清单**:
1. ✅ 选择支付网关（Stripe / 支付宝 / 微信支付）
2. ✅ 实现支付创建 API
   - 创建 `app/api/payments/create/route.ts`
   - 调用支付网关 API 创建支付会话
3. ✅ 实现支付回调 API
   - 创建 `app/api/payments/webhook/route.ts`
   - 验证回调签名
   - 更新订单状态
4. ✅ 修改前端支付流程
   - 替换 `mockPay()` 为真实支付 API 调用
   - 处理支付成功/失败回调

**预计时间**: 5-7 天

**风险**: ⚠️ **暂不建议上线** - 支付系统完全模拟，无法处理真实交易

---

### 阶段 5: 用户系统整合（优先级：🟢 中）

**目标**: 统一用户系统，使用 Supabase Auth

**任务清单**:
1. ✅ 迁移前端用户系统
   - 移除 `store/authStore.tsx` 中的 localStorage 用户系统
   - 统一使用 Supabase Auth
   - 更新所有使用 `useAuth()` 的组件

2. ✅ 更新订单关联
   - 将订单的 `user_id` 关联到 Supabase Auth 用户 ID
   - 更新订单查询逻辑

**预计时间**: 3-4 天

**风险**: 如果用户系统未整合，数据不一致，用户体验割裂

---

### 阶段 6: n8n 自动化集成（优先级：🟢 低）

**目标**: 实现自动化流程，提升运营效率

**任务清单**:
1. ✅ 规划自动化流程
   - 订单通知
   - 库存预警
   - 数据备份
   - 营销自动化

2. ✅ 创建 webhook 端点
   - 创建 `app/api/webhooks/orders/route.ts`
   - 创建 `app/api/webhooks/inventory/route.ts`

3. ✅ 配置 n8n 流程
   - 设置触发器（Supabase webhook / 定时任务）
   - 配置动作（发送邮件 / 短信 / 数据备份）

**预计时间**: 5-7 天

**风险**: 如果自动化未实现，运营效率较低

---

## 总结

### 这个项目离"真正可上线"还差哪些关键模块？

1. **🔴 数据库结构不完整**
   - `profiles` 表缺失 → 管理后台无法使用
   - `orders` 表缺失 → 订单数据无法持久化
   - RLS 策略不完整 → 存在安全风险

2. **🔴 支付系统完全模拟**
   - 无真实支付集成 → 无法处理真实交易
   - 无回调校验 → 支付状态不可靠

3. **🟡 商品管理功能不完善**
   - 无法上传图片 → 管理员体验差
   - 无法编辑规格 → 商品信息不完整

4. **🟡 用户系统未整合**
   - 两套用户系统 → 数据不一致，用户体验割裂

### 哪个模块如果继续忽略，会导致最大风险？

**🔴 `profiles` 表缺失**

**原因**:
1. **管理后台完全无法使用**: 所有 `/admin/*` 路由依赖 `profiles.admin` 字段进行权限检查
2. **阻塞其他功能**: 如果管理后台无法使用，商品管理、订单管理等功能都无法实现
3. **影响范围大**: 这是整个管理系统的核心依赖

**如果忽略的后果**:
- 管理后台登录后无法访问任何功能
- 无法管理商品、订单等数据
- 项目无法进入生产环境

**建议**: 优先创建 `profiles` 表迁移脚本，确保管理后台可用。

---

**文档版本**: 1.0  
**最后更新**: 2024  
**维护者**: 开发团队

