// API 路由：获取超级特惠（首页展示）
// GET /api/home/super-deals
// 
// ⚠️ DEPRECATED: 此 API 已废弃，请使用 /api/deals
// 旧的 super_deals 表已不再使用，超级特惠已改为独立商品库 super_deal_products
// 此文件保留仅为向后兼容，建议迁移到新 API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // 查询所有启用的超级特惠，JOIN products
    const { data, error } = await supabase
      .from('super_deals')
      .select(`
        id,
        deal_type,
        discount_percent,
        order_index,
        product:products!product_id (
          id,
          name,
          image_url,
          price_current,
          price_original,
          description,
          stock,
          status
        )
      `)
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    if (error) {
      console.error('[SuperDeals] query error:', error)
      return NextResponse.json({
        data: [],
        error: null
      })
    }

    // 过滤掉没有 product 的记录
    const filteredData = (data || []).filter((item: any) => item.product && item.product.id)

    console.log('[SuperDeals] loaded', filteredData.length, 'deals')

    return NextResponse.json({
      data: filteredData,
      error: null
    })
  } catch (error: unknown) {
    console.error('[SuperDeals] fatal error:', error)
    return NextResponse.json(
      { data: [], error: null }
    )
  }
}

