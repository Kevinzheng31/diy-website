# P0 商品数据模型验收指南

## 零、根因分析与修复说明

### 问题描述
执行 056.sql 时报错：
```
ERROR: 23514: new row for relation "categories" violates check constraint "categories_domain_check"
```

### 根因确认

| 优先级 | 问题类型 | 结论 |
|--------|----------|------|
| P1 | **约束设计演进** | ✅ 055.sql 用单数 `('part','build','peripheral')`，P0 设计用复数 |
| P2 | ON CONFLICT 覆盖 domain | ✅ 旧版 `ON CONFLICT DO UPDATE SET domain = EXCLUDED.domain` 违规 |

### 修复方案（符合约束保护原则）

**这是【设计演进】而非【绕过】的证明：**
1. 055.sql 的单数命名 `('part','build','peripheral')` 是早期设计
2. P0 规范统一使用复数 `('parts','builds','peripherals')` 以匹配"产品域"语义
3. 所有现有数据值都是合法的，只是命名规范变更
4. 约束被**替换为新版本**，而非**删除来绕过**

**修复要点：**
```sql
-- 1. 只删除旧的【单数形式】约束（设计演进）
IF r.def LIKE '%''part''%' THEN
    EXECUTE format('ALTER TABLE categories DROP CONSTRAINT %I', r.conname);
END IF;

-- 2. 更新数据（单数 → 复数）
UPDATE categories SET domain = 'parts' WHERE domain = 'part';

-- 3. 添加新的【复数形式】约束
ALTER TABLE categories ADD CONSTRAINT categories_domain_check 
CHECK (domain IN ('parts', 'builds', 'peripherals'));

-- 4. ON CONFLICT 不覆盖 domain（保护约束）
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    sort_order = EXCLUDED.sort_order;
-- 注意：不包含 domain = EXCLUDED.domain
```

### 分类 vs 类型 分离

| 表 | 用途 | 示例 slug/code |
|----|------|----------------|
| **categories** | 前台导航分类 | `processors`, `graphics-cards`, `mice` |
| **product_types** | 商品类型 + specs_schema | `cpu`, `gpu`, `mouse` |

**关键区别：**
- `categories.slug = 'processors'` → 用于 URL 导航
- `product_types.code = 'cpu'` → 用于 specs 模板匹配

---

## 一、迁移文件路径

| 文件 | 说明 |
|------|------|
| `migrations/056_p0_product_domain_type_specs_system.sql` | 主迁移：约束演进、product_types、RLS |
| `migrations/056_verify.sql` | 验证脚本：检查约束完整性 |
| `migrations/057_p0_seed_data.sql` | 种子数据：CPU/GPU/RAM/SSD/外设/整机各 2 条 |

## 二、RLS 策略说明

### 管理员判定方式
- 使用 `profiles.is_admin = true` 判定管理员身份
- 服务端通过 `lib/supabase/adminAuth.ts` 的 `verifyAdminUser` 函数验证

### RLS 策略汇总

| 表 | SELECT (匿名/普通用户) | SELECT (管理员) | INSERT/UPDATE/DELETE |
|----|----------------------|-----------------|---------------------|
| categories | `is_active = true` | 全部 | 仅管理员 |
| product_types | `is_active = true` | 全部 | 仅管理员 |
| products | `status = 'active'` | 全部 | 仅管理员 |
| profiles | 自己的记录 | 自己的记录 | 自己的记录 |

## 三、主要新增/修改文件列表

### 数据库迁移
- `migrations/056_p0_product_domain_type_specs_system.sql` (新增)
- `migrations/057_p0_seed_data.sql` (新增)

### 后端 API
- `app/api/admin/product-types/route.ts` (新增) - 商品类型列表
- `app/api/admin/categories/route.ts` (新增) - 分类管理
- `app/api/admin/products/route.ts` (重写) - 商品 CRUD + 严格校验
- `app/api/admin/products/[id]/route.ts` (重写) - 单个商品管理
- `app/api/products/route.ts` (修改) - 前台商品列表，支持新状态值
- `app/api/categories/route.ts` (修改) - 前台分类，支持新 domain 值

### 工具库
- `lib/specsValidator.ts` (新增) - specs 校验器
- `utils/specsFormat.ts` (新增) - specs 格式化工具

### 前端页面/组件
- `app/admin/(protected)/products/new/page.tsx` (重写) - 防填错的商品新建流程
- `components/ProductDetail/ProductSpecs.tsx` (修改) - specs 展示组件

### 类型定义
- `types/homeModule.ts` (已存在) - 无需修改

## 四、curl 测试示例

### 前置条件
1. 运行迁移 SQL
2. 获取管理员 JWT Token（登录后从浏览器 DevTools 获取）

```bash
# 设置环境变量
export BASE_URL="http://localhost:3000"
export ADMIN_TOKEN="your_admin_jwt_token_here"
```

### 测试用例

#### ✅ 成功案例 1：获取商品类型列表
```bash
curl -X GET "$BASE_URL/api/admin/product-types?domain=parts" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json"

# 预期响应：
# {
#   "ok": true,
#   "data": [
#     { "code": "cpu", "name": "CPU处理器", "domain": "parts", "specs_schema": {...} },
#     { "code": "gpu", "name": "显卡", "domain": "parts", "specs_schema": {...} },
#     ...
#   ]
# }
```

#### ✅ 成功案例 2：创建商品（完整合法数据）
```bash
curl -X POST "$BASE_URL/api/admin/products" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "测试 CPU - i5-14600K",
    "subtitle": "14核20线程",
    "domain": "parts",
    "type_code": "cpu",
    "category_id": "<cpu分类的UUID>",
    "brand": "Intel",
    "price_current": 2199,
    "price_original": 2499,
    "stock": 50,
    "status": "draft",
    "images": [{"url": "https://example.com/img.jpg", "alt": "CPU图片", "sort_order": 0}],
    "specs": {
      "performance": "high",
      "usage": "gaming",
      "socket": "LGA1700",
      "tdp": 125,
      "igpu": true
    }
  }'

# 预期响应：
# {
#   "ok": true,
#   "data": { "id": "...", "name": "测试 CPU - i5-14600K", ... }
# }
```

#### ❌ 失败案例 1：缺少管理员权限
```bash
curl -X POST "$BASE_URL/api/admin/products" \
  -H "Content-Type: application/json" \
  -d '{"name": "Test"}'

# 预期响应：
# {
#   "ok": false,
#   "error": { "code": "UNAUTHORIZED", "message": "需要管理员权限" }
# }
```

#### ❌ 失败案例 2：domain 与 type_code 不匹配
```bash
curl -X POST "$BASE_URL/api/admin/products" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "错误商品",
    "domain": "peripherals",
    "type_code": "cpu",
    "category_id": "<任意UUID>",
    "price_current": 100,
    "specs": {}
  }'

# 预期响应：
# {
#   "ok": false,
#   "error": {
#     "code": "VALIDATION_ERROR",
#     "message": "请求参数验证失败",
#     "fields": { "domain": "domain 不匹配: 商品 domain (peripherals) != type domain (parts)" }
#   }
# }
```

#### ❌ 失败案例 3：specs 缺少必填字段
```bash
curl -X POST "$BASE_URL/api/admin/products" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "缺少 specs 的 CPU",
    "domain": "parts",
    "type_code": "cpu",
    "category_id": "<cpu分类的UUID>",
    "price_current": 100,
    "specs": {
      "performance": "high"
    }
  }'

# 预期响应：
# {
#   "ok": false,
#   "error": {
#     "code": "VALIDATION_ERROR",
#     "message": "specs 校验失败",
#     "fields": {
#       "specs.usage": "使用场景 是必填项",
#       "specs.socket": "CPU插槽 是必填项",
#       "specs.tdp": "TDP功耗(W) 是必填项",
#       "specs.igpu": "集成显卡 是必填项"
#     }
#   }
# }
```

#### ❌ 失败案例 4：specs 枚举值非法
```bash
curl -X POST "$BASE_URL/api/admin/products" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "非法 specs 的 CPU",
    "domain": "parts",
    "type_code": "cpu",
    "category_id": "<cpu分类的UUID>",
    "price_current": 100,
    "specs": {
      "performance": "super_mega_ultra",
      "usage": "gaming",
      "socket": "AM5",
      "tdp": 100,
      "igpu": true
    }
  }'

# 预期响应：
# {
#   "ok": false,
#   "error": {
#     "code": "VALIDATION_ERROR",
#     "message": "specs 校验失败",
#     "fields": {
#       "specs.performance": "性能定位 必须是以下值之一: 入门级/主流级/高端级/旗舰级"
#     }
#   }
# }
```

## 五、验收检查清单

| 检查项 | 验证方法 | 预期结果 |
|--------|----------|----------|
| A) 任何商品都有 domain+type_code+category_id+specs 且 specs 合法 | 查询数据库 `SELECT domain, type_code, category_id, specs FROM products LIMIT 5` | 所有字段非空 |
| B) 新增 type（只改 product_types.specs_schema）无需改 products 表 | 插入新的 product_types 记录 | 成功，无需 ALTER TABLE |
| C) 普通用户无法调用 /api/admin/** 成功写入 | 不带 Token 调用 POST /api/admin/products | 返回 401 |
| D) 前台只能看到 status=active 的商品 | 调用 GET /api/products | 只返回 status=active 的商品 |
| E) 管理员后台新增商品：不选 type 就无法填 specs | 访问 /admin/products/new | Step 2 必须选择类型后才能进入 Step 4 |
| F) 缺 required 无法保存；enum 错误无法保存 | 尝试提交不完整/非法数据 | 返回 VALIDATION_ERROR |

## 六、数据库验证 SQL

```sql
-- 验证 product_types 数量
SELECT COUNT(*) AS product_types_count FROM product_types;
-- 预期: >= 12 条

-- 验证 categories 数量
SELECT COUNT(*) AS categories_count FROM categories WHERE is_active = true;
-- 预期: >= 16 条

-- 按 domain 统计分类
SELECT domain, COUNT(*) FROM categories GROUP BY domain;
-- 预期: parts >= 8, builds >= 4, peripherals >= 4

-- 验证种子商品（按 type_code 分组）
SELECT type_code, COUNT(*) FROM products WHERE type_code IS NOT NULL GROUP BY type_code;
-- 预期: cpu=2, gpu=2, ram=2, ssd=2, mouse=2, keyboard=2, build=2

-- 验证 RLS：普通用户只能看到 active 商品
-- 使用 anon key 执行
SELECT COUNT(*) FROM products; -- 应该只返回 status='active' 的
```

## 七、前台验证

1. 访问首页，确认分类导航从数据库加载（非写死）
2. 点击分类，确认商品列表正确筛选
3. 点击商品，确认详情页显示 specs 摘要
4. 确认只有 status=active 的商品可见

## 八、后台验证

1. 访问 /admin/products/new
2. 按步骤流程：选择 domain -> 选择 type -> 选择 category -> 填写信息
3. 验证 specs 动态表单根据 type 生成
4. 验证必填字段标红
5. 尝试提交不完整数据，确认被拦截
6. 提交完整数据，确认创建成功
