// Admin API 路由：轮播管理
// GET /api/admin/banners - 获取所有轮播（管理员）
// POST /api/admin/banners - 创建轮播
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import type { Banner, CreateBannerInput } from '@/types/homeContent'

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

    // 查询所有轮播（包括未启用的），按 order_index 排序
    const { data, error } = await supabase
      .from('banners')
      .select('*')
      .order('order_index', { ascending: true })

    if (error) {
      console.error('查询轮播失败:', error)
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
    console.error('获取轮播失败:', error)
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
    const body: CreateBannerInput = await request.json()

    // 验证必填字段
    if (!body.title || !body.image_url) {
      return NextResponse.json(
        { data: null, error: '标题和图片URL为必填项' },
        { status: 400 }
      )
    }

    // 如果没有指定 order_index，自动设置为最大值 + 1
    let orderIndex = body.order_index
    if (orderIndex === undefined) {
      const { data: maxBanner } = await supabase
        .from('banners')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1)
        .single()

      orderIndex = maxBanner ? (maxBanner.order_index || 0) + 1 : 0
    }

    // 创建轮播
    const { data: newBanner, error: insertError } = await supabase
      .from('banners')
      .insert({
        title: body.title,
        subtitle: body.subtitle || null,
        image_url: body.image_url,
        link_url: body.link_url || null,
        order_index: orderIndex,
        is_active: body.is_active !== undefined ? body.is_active : true,
        start_time: body.start_time || null,
        end_time: body.end_time || null,
      })
      .select()
      .single()

    if (insertError) {
      console.error('创建轮播失败:', insertError)
      return NextResponse.json(
        { data: null, error: insertError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: newBanner,
      error: null
    }, { status: 201 })
  } catch (error: unknown) {
    console.error('创建轮播失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

