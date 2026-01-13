// API 路由：获取今日特价（首页展示）
// GET /api/home/featured-deals
// 注意：此 API 与 /api/home/featured 功能相同，为了路径一致性而创建
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { FeaturedDeal } from '@/types/homeContent'

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { data: null, error: '服务器配置错误' },
        { status: 500 }
      )
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 查询今日特价，JOIN products 表获取商品信息，按 order_index 排序
    const { data, error } = await supabase
      .from('featured_deals')
      .select(`
        *,
        product:products!product_id (
          id,
          name,
          image_url,
          price_current,
          price_original,
          status,
          stock
        )
      `)
      .order('order_index', { ascending: true })

    if (error) {
      console.error('查询今日特价失败:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    // 手动过滤：确保只返回启用的且在时间范围内的特价
    // P0修复：过滤掉下架商品（status != 'on_shelf'）
    const now = new Date()
    const activeDeals = (data || []).filter((deal: FeaturedDeal) => {
      if (!deal.is_active) return false
      if (deal.start_time && new Date(deal.start_time) > now) return false
      if (deal.end_time && new Date(deal.end_time) < now) return false
      // P0修复：只返回上架商品（status = 'on_shelf'）
      if (!deal.product || deal.product.status !== 'on_shelf') return false
      return true
    })

    return NextResponse.json({
      data: activeDeals,
      error: null
    })
  } catch (error: unknown) {
    console.error('获取今日特价失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

