// API 路由：获取超级特惠统计数据
// GET /api/deals/stats
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY

    if (!supabaseAnonKey) {
      console.error('[Deals Stats API] Missing Supabase anon key')
      return NextResponse.json({ data: null, error: 'Server config error' })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      supabaseAnonKey,
      { auth: { persistSession: false } }
    )

    // 查询所有上架的超级特惠商品
    const { data, error } = await supabase
      .from('super_deal_products')
      .select(`
        id,
        deal_type,
        original_price,
        deal_price,
        discount_percent,
        stock,
        status
      `)
      .eq('status', 'ON_SALE')

    if (error) {
      console.error('[Deals Stats] query error:', error)
      return NextResponse.json({ data: null, error: error.message })
    }

    const products = data || []

    // 计算统计数据
    let totalDiscount = 0
    let discountCount = 0
    let lowStockCount = 0
    
    // 按类型统计
    const typeCounts = {
      all: products.length,
      used: 0,
      like_new: 0,
      new_deal: 0,
      clearance: 0,
    }

    products.forEach((item: any) => {
      // 计算折扣
      let discount = item.discount_percent
      if (!discount && item.deal_price && item.original_price) {
        discount = Math.round(
          ((item.original_price - item.deal_price) / item.original_price) * 100
        )
      }
      if (discount && discount > 0) {
        totalDiscount += discount
        discountCount++
      }

      // 统计低库存
      if (item.stock > 0 && item.stock <= 5) {
        lowStockCount++
      }

      // 按类型统计
      const dealType = item.deal_type as keyof typeof typeCounts
      if (dealType && typeCounts[dealType] !== undefined) {
        typeCounts[dealType]++
      }
    })

    const averageDiscount = discountCount > 0 
      ? Math.round(totalDiscount / discountCount) 
      : 0

    // 模拟今日已售数据（实际应从订单表统计）
    // TODO: 从订单表统计真实数据
    const soldToday = Math.floor(Math.random() * 50) + 10

    const stats = {
      totalDeals: products.length,
      averageDiscount,
      lowStockCount,
      soldToday,
      typeCounts,
    }

    console.log('[Deals Stats] calculated:', stats)

    return NextResponse.json({
      data: stats,
      error: null,
    })
  } catch (error: unknown) {
    console.error('[Deals Stats] fatal error:', error)
    return NextResponse.json({ data: null, error: 'Internal server error' })
  }
}
