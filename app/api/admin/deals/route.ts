// Admin API 路由：超级特惠商品管理 - 获取列表和创建
// GET /api/admin/deals - 获取列表
// POST /api/admin/deals - 创建
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { getDerivedStatus } from '@/utils/productAvailability'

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

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // 查询所有超级特惠商品（包括未启用的）
    const { data, error } = await supabase
      .from('super_deal_products')
      .select('*')
      .order('order_index', { ascending: true })

    if (error) {
      console.error('[AdminDeals] query error:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    console.log('[AdminDeals] loaded', (data || []).length, 'deals')

    // 为每个商品计算derived_status（统一状态模型）
    const dealsWithStatus = (data || []).map((deal: any) => ({
      ...deal,
      stock: Number(deal.stock) || 0,
      derived_status: getDerivedStatus({
        status: deal.status || 'OFF_SALE',
        stock: Number(deal.stock) || 0,
        scheduled_at: deal.scheduled_at || null
      })
    }))

    return NextResponse.json({
      data: dealsWithStatus,
      error: null
    })
  } catch (error: unknown) {
    console.error('获取超级特惠商品失败:', error)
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

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // 解析请求体
    const body = await request.json()

    console.log('[AdminDeals] create payload:', body)

    // 验证必填字段
    if (!body.title) {
      return NextResponse.json(
        { data: null, error: '商品标题为必填项' },
        { status: 400 }
      )
    }

    if (!body.deal_type) {
      return NextResponse.json(
        { data: null, error: '特惠类型为必填项' },
        { status: 400 }
      )
    }

    // 验证 deal_type
    const validTypes = ['used', 'like_new', 'new_deal']
    if (!validTypes.includes(body.deal_type)) {
      return NextResponse.json(
        { data: null, error: `特惠类型必须是以下之一: ${validTypes.join(', ')}` },
        { status: 400 }
      )
    }

    if (!body.original_price || Number(body.original_price) <= 0) {
      return NextResponse.json(
        { data: null, error: '原价必须大于0' },
        { status: 400 }
      )
    }

    // 验证价格逻辑：deal_price 和 discount_percent 至少有一个
    if (!body.deal_price && !body.discount_percent) {
      return NextResponse.json(
        { data: null, error: '特惠价和折扣百分比至少填写一个' },
        { status: 400 }
      )
    }

    // 如果同时填写了 deal_price 和 discount_percent，以 deal_price 为准
    let finalDealPrice = body.deal_price
    let finalDiscountPercent = body.discount_percent

    if (finalDealPrice && finalDiscountPercent) {
      // 以 deal_price 为准，重新计算 discount_percent
      finalDiscountPercent = Math.round(
        ((Number(body.original_price) - Number(finalDealPrice)) / Number(body.original_price)) * 100
      )
    } else if (!finalDealPrice && finalDiscountPercent) {
      // 根据 discount_percent 计算 deal_price
      finalDealPrice = Number(body.original_price) * (1 - Number(finalDiscountPercent) / 100)
    }

    // 创建超级特惠商品
    // 统一状态枚举：ON_SALE, OFF_SALE, SOLD_OUT, SCHEDULED
    let statusValue: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED' = body.status || 'ON_SALE'
    
    // 验证状态值
    const validStatuses = ['ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED']
    if (!validStatuses.includes(statusValue)) {
      statusValue = 'ON_SALE'  // 默认值
    }
    
    // 如果状态是SCHEDULED，必须提供scheduled_at
    if (statusValue === 'SCHEDULED' && !body.scheduled_at) {
      return NextResponse.json(
        { data: null, error: '定时上架必须填写上架时间' },
        { status: 400 }
      )
    }
    
    const insertData: any = {
      title: body.title,
      deal_type: body.deal_type,
      description: body.description || null,
      cover_image: body.cover_image || null,
      images: body.images || [],
      original_price: Number(body.original_price),
      deal_price: finalDealPrice ? Number(finalDealPrice) : null,
      discount_percent: finalDiscountPercent || null,
      currency: body.currency || 'USD',
      stock: body.stock || 0,
      condition_note: body.condition_note || null,
      order_index: body.order_index ?? 0,
      status: statusValue,
    }
    
    // 只有SCHEDULED状态才设置scheduled_at
    if (statusValue === 'SCHEDULED' && body.scheduled_at) {
      insertData.scheduled_at = body.scheduled_at
    } else {
      insertData.scheduled_at = null
    }

    const { data: newDeal, error: insertError } = await supabase
      .from('super_deal_products')
      .insert(insertData)
      .select()
      .single()

    if (insertError) {
      console.error('创建超级特惠商品失败:', insertError)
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
    console.error('创建超级特惠商品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

