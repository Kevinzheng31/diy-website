// API 路由：获取新品上市（专区列表页展示）
// GET /api/collections/new-products
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { NewProduct } from '@/types/homeContent'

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

    // 查询新品上市，JOIN products 表获取商品信息
    // 严格条件：home_new_products.is_active = true
    // 严格排序：ORDER BY home_new_products.order_index ASC
    // 不做 slice，返回所有符合条件的数据
    // 数据来源与首页完全一致
    const { data, error } = await supabase
      .from('home_new_products')
      .select(`
        *,
        product:products!product_id (
          id,
          name,
          image_url,
          price_current,
          price_original,
          is_active,
          stock,
          created_at
        )
      `)
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    if (error) {
      console.error('查询新品上市失败:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    // 过滤掉商品信息为空的数据，以及明确下架商品（is_active === false）
    const activeNewProducts = (data || []).filter((item: NewProduct) => {
      if (!item.product) {
        return false
      }
      return (item.product as { is_active?: boolean }).is_active !== false
    })

    // 添加调试日志
    console.log(`[collections/new-products API] 查询到 ${data?.length || 0} 条记录，过滤后 ${activeNewProducts.length} 条有效记录`)

    return NextResponse.json({
      data: activeNewProducts,
      total: activeNewProducts.length,
      error: null
    })
  } catch (error: unknown) {
    console.error('获取新品上市失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}
