// API 路由：获取新品上市
// GET /api/home/new-arrivals
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { NewProduct } from '@/types/homeContent'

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
    const { data, error } = await supabase
      .from('new_arrivals')
      .select(`
        *,
        product:products!product_id (
          id,
          name,
          image_url,
          price_current,
          price_original
        )
      `)
      .order('order_index', { ascending: true })

    if (error) {
      console.error('查询新品上市失败:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: data || [],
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

