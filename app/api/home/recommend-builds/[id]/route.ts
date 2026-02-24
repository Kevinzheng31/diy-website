// API 路由：获取单个装机推荐详情
// GET /api/home/recommend-builds/[id]
// 
// 重要：必须明确 select price 字段，不使用通配符
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// 禁用缓存，确保数据一致性
export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    const { id } = params

    // 【关键修复】明确列出所有字段，确保 price 被正确返回
    // 与列表页 API 保持完全一致的字段列表
    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('id, title, subtitle, description, cover_image, price, order_index, spec')
      .eq('id', id)
      .eq('is_active', true)
      .single()

    if (error) {
      console.error('[RecommendBuildDetail] query error:', error)
      return NextResponse.json({ data: null, error: null })
    }

    if (!data) {
      return NextResponse.json({ data: null, error: null })
    }

    // 处理 spec 字段
    let spec = data.spec
    if (spec === null || spec === undefined) {
      spec = {}
    } else if (typeof spec === 'string') {
      try {
        spec = JSON.parse(spec)
      } catch {
        spec = {}
      }
    } else if (typeof spec === 'object' && Array.isArray(spec)) {
      spec = {}
    }

    // 返回数据，price 直接来自数据库，不做任何处理
    return NextResponse.json({
      data: {
        id: data.id,
        title: data.title,
        subtitle: data.subtitle,
        description: data.description,
        cover_image: data.cover_image,
        price: data.price,  // 【唯一来源】直接使用数据库值
        order_index: data.order_index,
        spec: spec
      },
      error: null
    })
  } catch (error: unknown) {
    console.error('[RecommendBuildDetail] fatal error:', error)
    return NextResponse.json({ data: null, error: null })
  }
}

