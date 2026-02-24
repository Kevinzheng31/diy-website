// 【已弃用 - 今日特价】今日特价唯一数据源为 GET /api/home/daily-deals（lib/getTodayDeals）。
// 首页与 /deals/today 列表页均已使用该 API，本接口不再用于今日特价展示。
// GET /api/collections/today-deals
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// 禁用缓存，确保每次请求都从数据库实时读取数据
export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    const now = new Date().toISOString()

    // 查询所有启用的特价
    const { data: allData, error: queryError } = await supabase
      .from('home_daily_deals')
      .select(`
        *,
        product:products!product_id (
          id,
          name,
          image_url,
          price_current,
          price_original,
          is_active,
          stock
        )
      `)
      .eq('is_active', true)
      .lte('start_at', now)

    if (queryError) {
      console.error('[collections/today-deals] query error:', queryError)
      return NextResponse.json(
        { data: [], error: null }
      )
    }

    // 过滤逻辑：只保留有商品且商品未明确下架（is_active !== false）
    let filteredData = (allData || []).filter((deal: any) => {
      const hasProduct = deal.product && deal.product.id
      if (!hasProduct) {
        return false
      }
      return deal.product.is_active !== false
    })
    
    // 手动过滤：end_at IS NULL OR end_at >= now
    filteredData = filteredData.filter((deal: any) => {
      if (!deal.end_at) {
        return true
      }
      const endAtDate = new Date(deal.end_at)
      const nowDate = new Date(now)
      return endAtDate >= nowDate
    })

    // 去重：同一 product_id 只保留一个，优先保留 order_index 最小的
    const productMap = new Map<string, any>()
    filteredData.forEach((deal: any) => {
      const productId = deal.product.id
      const existingDeal = productMap.get(productId)
      
      if (!existingDeal) {
        productMap.set(productId, deal)
      } else {
        const existingIndex = existingDeal.order_index ?? existingDeal.sort ?? 0
        const currentIndex = deal.order_index ?? deal.sort ?? 0
        if (currentIndex < existingIndex) {
          productMap.set(productId, deal)
        }
      }
    })
    
    filteredData = Array.from(productMap.values())

    // 排序：先按 order_index，再按 sort（兼容历史字段）
    filteredData.sort((a: any, b: any) => {
      const aIndex = a.order_index ?? a.sort ?? 0
      const bIndex = b.order_index ?? b.sort ?? 0
      
      if (aIndex !== bIndex) {
        return aIndex - bIndex
      }
      
      const aSort = a.sort ?? 0
      const bSort = b.sort ?? 0
      return aSort - bSort
    })

    console.log(`[collections/today-deals API] 查询到 ${filteredData.length} 条有效记录`)

    return NextResponse.json({
      data: filteredData,
      total: filteredData.length,
      error: null
    })
  } catch (error: unknown) {
    console.error('获取今日特价失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: [], error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}
