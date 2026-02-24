/**
 * 今日特价唯一数据源（Single Source of Truth）
 *
 * 所有「今日特价」展示（首页模块、/deals/today 列表页）必须通过本方法获取数据，
 * 严禁在前端或其它 API 中重新计算 discount / save，或使用其它表/接口。
 *
 * 规则：
 * - 数据表：daily_deals
 * - 条件：is_active = true, start_at <= now, (end_at IS NULL OR end_at >= now)
 * - 返回字段统一：original_price, deal_price, discount_percent, saved_amount
 */

import type { SupabaseClient } from '@supabase/supabase-js'

export interface GetTodayDealsOptions {
  /** 最多返回条数，不传则返回全部 */
  limit?: number
  /** 偏移量，用于分页；与 limit 搭配使用 */
  offset?: number
  /** 用于判断有效期的“当前时间”ISO 字符串，默认使用调用时的服务器时间 */
  now?: string
}

export interface TodayDealItem {
  id: string
  product_id: string
  original_price: number
  deal_price: number
  discount_percent: number
  saved_amount: number
  sort_order: number
  is_active: boolean
  start_at: string
  end_at: string | null
  product: {
    id: string
    name: string
    image_url?: string | null
    is_active?: boolean
    stock?: number
  }
}

/**
 * 获取当前有效的今日特价列表。
 * 仅在服务端调用，且必须传入已使用 service role 的 Supabase 客户端。
 */
export async function getTodayDeals(
  supabase: SupabaseClient,
  options: GetTodayDealsOptions = {}
): Promise<TodayDealItem[]> {
  const nowISO = options.now ?? new Date().toISOString()

  const { data: allData, error } = await supabase
    .from('daily_deals')
    .select(
      `
      id,
      product_id,
      original_price,
      deal_price,
      discount_percent,
      saved_amount,
      sort_order,
      is_active,
      start_at,
      end_at,
      product:products!product_id (
        id,
        name,
        image_url,
        is_active,
        stock
      )
    `
    )
    .eq('is_active', true)
    .lte('start_at', nowISO)
    .order('sort_order', { ascending: true, nullsFirst: false })

  if (error) {
    throw error
  }

  const rows = allData ?? []

  const getDealProduct = (deal: any) => Array.isArray(deal.product) ? deal.product[0] : deal.product

  // 1. 只保留有 product 的记录
  let filtered = rows.filter((deal: any) => {
    const product = getDealProduct(deal)
    return Boolean(product && product.id)
  })

  // 2. end_at IS NULL OR end_at >= now（统一用 UTC）
  filtered = filtered.filter((deal: any) => {
    if (!deal.end_at) return true
    return new Date(deal.end_at) >= new Date(nowISO)
  })

  // 3. 同 product_id 去重，保留 sort_order 最小的一条
  const byProduct = new Map<string, any>()
  for (const d of filtered) {
    const product = getDealProduct(d)
    const pid = product?.id
    if (!pid) continue
    const cur = byProduct.get(pid)
    if (!cur || (d.sort_order != null && (cur.sort_order == null || d.sort_order < cur.sort_order))) {
      byProduct.set(pid, d)
    }
  }
  filtered = Array.from(byProduct.values())

  // 4. 再按 sort_order 排序
  filtered.sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))

  // 5. limit/offset 作用在最终结果上，保证与业务口径一致
  const start = options.offset ?? 0
  const slice = options.limit != null && options.limit > 0
    ? filtered.slice(start, start + options.limit)
    : options.offset != null && options.offset > 0
      ? filtered.slice(start)
      : filtered

  return slice.map((deal: any) => ({
    id: deal.id,
    product_id: deal.product_id,
    original_price: Number(deal.original_price),
    deal_price: Number(deal.deal_price),
    discount_percent: Number(deal.discount_percent),
    saved_amount: Number(deal.saved_amount),
    sort_order: deal.sort_order ?? 0,
    is_active: deal.is_active ?? true,
    start_at: deal.start_at,
    end_at: deal.end_at ?? null,
    product: getDealProduct(deal),
  }))
}
