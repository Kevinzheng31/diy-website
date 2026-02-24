# 今日特价唯一数据源说明

## 一、唯一数据函数与 API

| 层级 | 说明 |
|------|------|
| **数据函数** | `lib/getTodayDeals.ts` → `getTodayDeals(supabase, options?)` |
| **唯一 API** | `GET /api/home/daily-deals`（内部调用 `getTodayDeals`） |
| **Query 参数** | `limit?`、`offset?`，均为可选 |

规则由 `getTodayDeals` 统一保证：

- 表：`daily_deals`
- 条件：`is_active = true`，`start_at <= now`，`end_at IS NULL OR end_at >= now`
- 返回字段：`original_price`、`deal_price`、`discount_percent`、`saved_amount`（严禁在前端重新计算折扣/节省金额）

## 二、首页与列表页调用方式对比

| 场景 | 调用方式 | 说明 |
|------|----------|------|
| **首页今日特价模块** | `GET /api/home/daily-deals?limit=6`（或配置的 maxItems） | 只做「取前 N 条」，由 API 的 `limit` 控制，前端不 slice |
| **FeaturedProducts 今日特价** | `GET /api/home/daily-deals?limit=4` | 同上，不 slice |
| **今日特价列表页** `/deals/today` | `GET /api/home/daily-deals`（不传 limit） | 全量数据，与首页同一 API、同一口径 |

两端均使用同一 API、同一套返回字段，列表页直接使用 `original_price`、`deal_price`、`discount_percent`、`saved_amount` 传给 `TodayDealCard`，不做任何价格/折扣重算。

## 三、为何现在数据一定一致、之后也不会再乱

1. **单一入口**：所有「今日特价」展示都只来自 `getTodayDeals`，通过 `GET /api/home/daily-deals` 暴露；列表页已不再使用 `/api/collections/today-deals` 作为今日特价数据源。
2. **统一口径**：条数、原价、特价、折扣百分比、节省金额全部由 `daily_deals` 表及 `getTodayDeals` 定义，前端只展示，不参与计算。
3. **时间一致**：`now` 在服务端用 `new Date().toISOString()` 传入 `getTodayDeals`，首页与列表页共用同一套时间判断，避免因客户端时区或时间差导致不一致。
4. **禁止前端算价**：需求与实现中均禁止在前端对今日特价做 slice/filter 截断条数以外的二次处理，也不得用 `product.price_*` 或本地公式重算折扣/save。

因此，首页「今日特价」与「查看更多」进入的 `/deals/today` 在条数、价格、折扣、节省金额上保持一致，且后续只要继续只通过 `getTodayDeals` / `/api/home/daily-deals` 接入今日特价，就不会再出现此类数据口径不一致问题。

## 四、已弃用

- **今日特价职责**：`GET /api/collections/today-deals` 已不再作为今日特价的数据源；首页与 `/deals/today` 不得再使用该接口获取今日特价。
