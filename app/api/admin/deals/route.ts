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
    // MVP 稳定性修复：状态只允许 ON_SALE 和 OFF_SALE
    let statusValue: 'ON_SALE' | 'OFF_SALE' = body.status === 'ON_SALE' ? 'ON_SALE' : 'OFF_SALE'
    
    // MVP 稳定性修复：库存 = 0 时强制下架
    const stockValue = Number(body.stock) || 0
    if (stockValue <= 0) {
      statusValue = 'OFF_SALE'
    }
    
    // MVP 稳定性修复：库存 = 0 时禁止上架
    if (body.status === 'ON_SALE' && stockValue <= 0) {
      return NextResponse.json(
        { data: null, error: '库存为 0 时无法上架商品，请先设置库存' },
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
      stock: stockValue,
      condition_note: body.condition_note || null,
      order_index: body.order_index ?? 0,
      status: statusValue,
      scheduled_at: null,  // 清空定时上架字段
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

