// API 路由：获取所有热销产品（列表页展示）
// GET /api/home/hot-products/all
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { HotProduct } from '@/types/homeContent'

// 禁用缓存，确保每次请求都从数据库实时读取数据
export const revalidate = 0
export const dynamic = 'force-dynamic'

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

    // 查询所有热销产品，JOIN products 表获取商品信息
    // 严格条件：home_hot_products.is_active = true
    // 严格排序：ORDER BY home_hot_products.order_index ASC
    // 不做 slice，返回所有符合条件的数据
    const { data, error } = await supabase
      .from('home_hot_products')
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
      .order('order_index', { ascending: true })

    if (error) {
      console.error('查询热销产品失败:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    // 过滤掉商品信息为空的数据，以及明确下架商品（is_active === false）
    const activeHotProducts = (data || []).filter((item: HotProduct) => {
      if (!item.product) {
        return false
      }
      return (item.product as { is_active?: boolean }).is_active !== false
    })

    // 添加调试日志
    console.log(`[hot-products/all API] 查询到 ${data?.length || 0} 条记录，过滤后 ${activeHotProducts.length} 条有效记录`)

    return NextResponse.json({
      data: activeHotProducts,
      total: activeHotProducts.length,
      error: null
    })
  } catch (error: unknown) {
    console.error('获取热销产品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}
