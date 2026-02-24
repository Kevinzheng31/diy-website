// API 路由：获取装机推荐（首页展示）
// GET /api/home/recommend-builds
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// MVP 稳定性修复：禁用缓存，确保数据一致性
export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // 查询装机推荐，只返回启用的，按 order_index 排序
    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('id, title, subtitle, description, cover_image, price, order_index, spec')
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    if (error) {
      console.error('[RecommendBuilds] query error:', error)
      return NextResponse.json(
        { data: [], error: null }
      )
    }

    return NextResponse.json({
      data: data || [],
      error: null
    })
  } catch (error: unknown) {
    console.error('[RecommendBuilds] fatal error:', error)
    return NextResponse.json(
      { data: [], error: null }
    )
  }
}

