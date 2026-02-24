// Admin API 路由：今日特价管理 - 创建
// POST /api/admin/daily-deals/create
// 使用新的 daily_deals 表（独立价格字段）
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'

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

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // 解析请求体
    const body = await request.json()

    console.log('[DailyDealsAdmin] create payload:', body)

    // 验证必填字段
    if (!body.product_id) {
      return NextResponse.json(
        { data: null, error: '商品ID为必填项' },
        { status: 400 }
      )
    }

    if (!body.original_price || body.original_price <= 0) {
      return NextResponse.json(
        { data: null, error: '原价必须大于0' },
        { status: 400 }
      )
    }

    if (!body.deal_price || body.deal_price <= 0) {
      return NextResponse.json(
        { data: null, error: '特价必须大于0' },
        { status: 400 }
      )
    }

    if (body.deal_price >= body.original_price) {
      return NextResponse.json(
        { data: null, error: '特价必须小于原价' },
        { status: 400 }
      )
    }

    if (!body.start_at) {
      return NextResponse.json(
        { data: null, error: '开始时间为必填项' },
        { status: 400 }
      )
    }

    // 验证时间逻辑
    const startAt = new Date(body.start_at)
    if (isNaN(startAt.getTime())) {
      return NextResponse.json(
        { data: null, error: '开始时间格式无效' },
        { status: 400 }
      )
    }

    if (body.end_at) {
      const endAt = new Date(body.end_at)
      if (isNaN(endAt.getTime())) {
        return NextResponse.json(
          { data: null, error: '结束时间格式无效' },
          { status: 400 }
        )
      }
      if (endAt < startAt) {
        return NextResponse.json(
          { data: null, error: '结束时间必须晚于开始时间' },
          { status: 400 }
        )
      }
    }

    // 验证商品是否存在
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name')
      .eq('id', body.product_id)
      .single()

    if (productError || !product) {
      return NextResponse.json(
        { data: null, error: '商品不存在' },
        { status: 400 }
      )
    }

    // 计算折扣百分比和节省金额
    const originalPrice = parseFloat(body.original_price)
    const dealPrice = parseFloat(body.deal_price)
    const discountPercent = ((originalPrice - dealPrice) / originalPrice) * 100
    const savedAmount = originalPrice - dealPrice

    // 创建今日特价（使用新的 daily_deals 表）
    const insertData = {
      product_id: body.product_id,
      original_price: originalPrice,
      deal_price: dealPrice,
      discount_percent: Math.round(discountPercent * 100) / 100, // 保留2位小数
      saved_amount: Math.round(savedAmount * 100) / 100, // 保留2位小数
      sort_order: body.sort_order ?? body.order_index ?? 0,
      is_active: body.is_active !== undefined ? body.is_active : true,
      start_at: body.start_at,
      end_at: body.end_at || null,
    }

    const { data: newDeal, error: insertError } = await supabase
      .from('daily_deals')
      .insert(insertData)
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

