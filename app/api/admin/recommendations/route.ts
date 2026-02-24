// Admin API 路由：装机推荐管理
// GET /api/admin/recommendations - 获取所有推荐（管理员）
// POST /api/admin/recommendations - 创建推荐
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'

// 推荐装机数据类型
export interface RecommendBuild {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  cover_image: string | null
  price: number
  order_index: number
  is_active: boolean
  spec: Record<string, string> | null
  created_at: string
  updated_at: string
}

export interface CreateRecommendBuildInput {
  title: string
  subtitle?: string
  description?: string
  cover_image?: string
  price?: number
  order_index?: number
  is_active?: boolean
  spec?: Record<string, string>
}

export async function GET(request: NextRequest) {
  try {
    // 验证管理员权限
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json(
        { data: null, error: '无权限访问' },
        { status: 403 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return NextResponse.json(
        { data: null, error: '服务器配置错误' },
        { status: 500 }
      )
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 查询所有推荐（包括未启用的），按 order_index 排序
    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('*')
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) {
      console.error('查询推荐失败:', error)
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
    console.error('获取推荐失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // 验证管理员权限
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json(
        { data: null, error: '无权限访问' },
        { status: 403 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return NextResponse.json(
        { data: null, error: '服务器配置错误' },
        { status: 500 }
      )
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 解析请求体
    const body: CreateRecommendBuildInput = await request.json()

    // 验证必填字段
    if (!body.title || body.title.trim() === '') {
      return NextResponse.json(
        { data: null, error: '标题为必填项' },
        { status: 400 }
      )
    }

    // 验证 order_index 为整数
    if (body.order_index !== undefined && !Number.isInteger(body.order_index)) {
      return NextResponse.json(
        { data: null, error: '排序索引必须为整数' },
        { status: 400 }
      )
    }

    // 如果没有指定 order_index，自动设置为最大值 + 1
    let orderIndex = body.order_index
    if (orderIndex === undefined) {
      const { data: maxBuild } = await supabase
        .from('home_recommend_builds')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1)
        .maybeSingle()

      orderIndex = maxBuild ? (maxBuild.order_index || 0) + 1 : 0
    }

    // 验证 price 为数字（如果提供了）
    if (body.price !== undefined && (typeof body.price !== 'number' || body.price < 0)) {
      return NextResponse.json(
        { data: null, error: '价格必须为非负数' },
        { status: 400 }
      )
    }

    // 创建推荐
    const { data: newBuild, error: insertError } = await supabase
      .from('home_recommend_builds')
      .insert({
        title: body.title.trim(),
        subtitle: body.subtitle?.trim() || null,
        description: body.description?.trim() || null,
        cover_image: body.cover_image?.trim() || null,
        price: body.price || 0,
        order_index: orderIndex,
        is_active: body.is_active !== undefined ? body.is_active : true,
        spec: body.spec || {},
      })
      .select()
      .single()

    if (insertError) {
      console.error('创建推荐失败:', insertError)
      return NextResponse.json(
        { data: null, error: insertError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: newBuild,
      error: null
    }, { status: 201 })
  } catch (error: unknown) {
    console.error('创建推荐失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

