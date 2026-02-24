// Admin API 路由：今日特价管理 - 更新
// PUT /api/admin/daily-deals/update/[id]
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    // 如果更新价格相关字段，需要重新计算折扣和节省金额
    let originalPrice: number | undefined
    let dealPrice: number | undefined
    let discountPercent: number | undefined
    let savedAmount: number | undefined

    if (body.original_price !== undefined || body.deal_price !== undefined) {
      // 需要获取当前记录来计算
      const { data: currentDeal } = await supabase
        .from('daily_deals')
        .select('original_price, deal_price')
        .eq('id', params.id)
        .single()

      originalPrice = body.original_price !== undefined 
        ? parseFloat(body.original_price) 
        : currentDeal?.original_price
      dealPrice = body.deal_price !== undefined 
        ? parseFloat(body.deal_price) 
        : currentDeal?.deal_price

      if (!originalPrice || !dealPrice || originalPrice <= 0 || dealPrice <= 0) {
        return NextResponse.json(
          { data: null, error: '原价和特价必须大于0' },
          { status: 400 }
        )
      }

      if (dealPrice >= originalPrice) {
        return NextResponse.json(
          { data: null, error: '特价必须小于原价' },
          { status: 400 }
        )
      }

      discountPercent = ((originalPrice - dealPrice) / originalPrice) * 100
      savedAmount = originalPrice - dealPrice
    }

    // 验证时间逻辑（如果提供了时间字段）
    if (body.start_at) {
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
    }

    // 构建更新数据（使用新的 daily_deals 表）
    const updateData: any = {}
    if (body.product_id !== undefined) updateData.product_id = body.product_id
    if (originalPrice !== undefined) updateData.original_price = originalPrice
    if (dealPrice !== undefined) updateData.deal_price = dealPrice
    if (discountPercent !== undefined) updateData.discount_percent = Math.round(discountPercent * 100) / 100
    if (savedAmount !== undefined) updateData.saved_amount = Math.round(savedAmount * 100) / 100
    if (body.sort_order !== undefined) updateData.sort_order = body.sort_order
    if (body.order_index !== undefined) updateData.sort_order = body.order_index // 兼容旧字段
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.start_at !== undefined) updateData.start_at = body.start_at
    if (body.end_at !== undefined) updateData.end_at = body.end_at || null

    // 更新今日特价
    const { data: updatedDeal, error: updateError } = await supabase
      .from('daily_deals')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .single()

    if (updateError) {
      console.error('更新今日特价失败:', updateError)
      return NextResponse.json(
        { data: null, error: updateError.message },
        { status: 500 }
      )
    }

    if (!updatedDeal) {
      return NextResponse.json(
        { data: null, error: '今日特价不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      data: updatedDeal,
      error: null
    })
  } catch (error: unknown) {
    console.error('更新今日特价失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

