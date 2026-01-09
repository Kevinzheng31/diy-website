// API 路由：获取装机推荐（首页展示）
// GET /api/home/recommend-builds
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // 查询装机推荐，只返回启用的，按 order_index 排序，限制最多 4 条
    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('id, title, description, cover_image, order_index')
      .eq('is_active', true)
      .order('order_index', { ascending: true })
      .limit(4)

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

