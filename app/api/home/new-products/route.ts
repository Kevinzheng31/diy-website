// API 路由：获取新品上市（首页展示）
// GET /api/home/new-products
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

    // 查询新品上市，JOIN products 表获取商品信息，按 order_index 排序
    // 只返回启用的产品，不限制数量（返回所有启用的记录）
    // 确保按 order_index 排序，保证返回顺序正确
    // P0修复：JOIN时过滤掉不可售商品（status = 'active' AND stock > 0）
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
          status,
          stock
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

    // 过滤掉商品信息为空的数据，以及下架商品（修复：使用正确的状态值 ON_SALE）
    // 注意：不过滤 price 或 image_url 为空的数据，因为商品可能存在但没有价格或图片
    const activeNewProducts = (data || []).filter((item: NewProduct) => {
      if (!item.product) {
        return false
      }
      // 修复：只返回在售商品（status = 'ON_SALE'），匹配当前数据库状态机
      return item.product.status === 'ON_SALE'
    })

    // 添加调试日志，确保返回的数据数量正确
    console.log(`[new-products API] 查询到 ${data?.length || 0} 条记录，过滤后 ${activeNewProducts.length} 条有效记录`)

    return NextResponse.json({
      data: activeNewProducts,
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

