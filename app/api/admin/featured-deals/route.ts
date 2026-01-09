// Admin API 路由：今日特价管理
// GET /api/admin/featured-deals - 获取所有今日特价（管理员）
// POST /api/admin/featured-deals - 创建今日特价
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import type { FeaturedDeal, CreateFeaturedDealInput } from '@/types/homeContent'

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

    // 查询所有今日特价，JOIN products 表获取商品信息，按 order_index 排序
    const { data, error } = await supabase
      .from('featured_deals')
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
      console.error('查询今日特价失败:', error)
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
    console.error('获取今日特价失败:', error)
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
    const body: CreateFeaturedDealInput = await request.json()

    // 验证必填字段
    if (!body.product_id) {
      return NextResponse.json(
        { data: null, error: '商品ID为必填项' },
        { status: 400 }
      )
    }

    // 验证商品是否存在
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id')
      .eq('id', body.product_id)
      .single()

    if (productError || !product) {
      return NextResponse.json(
        { data: null, error: '商品不存在' },
        { status: 400 }
      )
    }

    // 如果没有指定 order_index，自动设置为最大值 + 1
    let orderIndex = body.order_index
    if (orderIndex === undefined) {
      const { data: maxDeal } = await supabase
        .from('featured_deals')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1)
        .single()

      orderIndex = maxDeal ? (maxDeal.order_index || 0) + 1 : 0
    }

    // 创建今日特价
    const { data: newDeal, error: insertError } = await supabase
      .from('featured_deals')
      .insert({
        product_id: body.product_id,
        discount_percent: body.discount_percent || null,
        is_active: body.is_active !== undefined ? body.is_active : true,
        start_time: body.start_time || null,
        end_time: body.end_time || null,
        order_index: orderIndex,
      })
      .select()
      .single()

    if (insertError) {
      console.error('创建今日特价失败:', insertError)
      return NextResponse.json(
        { data: null, error: insertError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: newDeal,
      error: null
    }, { status: 201 })
  } catch (error: unknown) {
    console.error('创建今日特价失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

