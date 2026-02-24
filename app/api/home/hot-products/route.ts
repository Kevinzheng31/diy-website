// API 路由：获取热销产品（首页展示）
// GET /api/home/hot-products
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

    // 查询热销产品，JOIN products 表获取商品信息，按 order_index 排序
    // 只返回启用的产品，不限制数量（返回所有启用的记录）
    // 上下架统一用 is_active：仅排除 false，NULL 视为上架（与 064/065 一致）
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

    // 记录商品ID列表（用于验证数据一致性）
    const productIds = activeHotProducts.map((item: HotProduct) => item.product?.id).filter(Boolean)
    
    // 添加调试日志，确保返回的数据数量正确
    console.log(`[hot-products API] 查询到 ${data?.length || 0} 条记录，过滤后 ${activeHotProducts.length} 条有效记录`)
    console.log(`[hot-products API] 返回的商品ID列表:`, productIds)
    if (activeHotProducts.length > 0) {
      console.log(`[hot-products API] 前5条数据:`, activeHotProducts.slice(0, 5).map((item: HotProduct) => ({
        id: item.id,
        product_id: item.product?.id,
        order_index: item.order_index,
        is_active: item.is_active
      })))
    }

    // 首页轻分页：最多返回 8 条数据
    const limitedProducts = activeHotProducts.slice(0, 8)

    return NextResponse.json({
      data: limitedProducts,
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
