// API 路由：获取装机配置推荐
// GET /api/home/build-recommendations
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { BuildRecommendation } from '@/types/homeContent'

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

    // 查询装机配置推荐，按 order_index 排序
    const { data, error } = await supabase
      .from('build_recommendations')
      .select('*')
      .order('order_index', { ascending: true })

    if (error) {
      console.error('查询装机配置推荐失败:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    // 处理 product_ids JSONB 字段，确保返回数组格式
    const processedData = (data || []).map((item: any) => ({
      ...item,
      product_ids: Array.isArray(item.product_ids) ? item.product_ids : []
    }))

    return NextResponse.json({
      data: processedData,
      error: null
    })
  } catch (error: unknown) {
    console.error('获取装机配置推荐失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

