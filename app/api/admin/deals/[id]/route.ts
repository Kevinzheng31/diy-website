// Admin API 路由：超级特惠商品管理 - 更新和删除
// PATCH /api/admin/deals/[id] - 更新
// DELETE /api/admin/deals/[id] - 删除
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { getDerivedStatus } from '@/utils/productAvailability'

export async function PATCH(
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

    // 如果更新了 deal_type，验证其有效性
    if (body.deal_type !== undefined) {
      const validTypes = ['used', 'like_new', 'new_deal']
      if (!validTypes.includes(body.deal_type)) {
        return NextResponse.json(
          { data: null, error: `特惠类型必须是以下之一: ${validTypes.join(', ')}` },
          { status: 400 }
        )
      }
    }

    // 如果更新了 original_price，验证
    if (body.original_price !== undefined && Number(body.original_price) <= 0) {
      return NextResponse.json(
        { data: null, error: '原价必须大于0' },
        { status: 400 }
      )
    }

    // 处理价格逻辑：如果同时提供了 deal_price 和 discount_percent，以 deal_price 为准
    let finalDealPrice = body.deal_price
    let finalDiscountPercent = body.discount_percent

    // 获取当前记录以计算价格
    const { data: currentDeal } = await supabase
      .from('super_deal_products')
      .select('original_price, deal_price, discount_percent')
      .eq('id', params.id)
      .single()

    if (currentDeal) {
      const originalPrice = body.original_price !== undefined 
        ? Number(body.original_price) 
        : Number(currentDeal.original_price)

      if (finalDealPrice !== undefined && finalDiscountPercent !== undefined) {
        // 以 deal_price 为准，重新计算 discount_percent
        finalDiscountPercent = Math.round(
          ((originalPrice - Number(finalDealPrice)) / originalPrice) * 100
        )
      } else if (finalDealPrice === undefined && finalDiscountPercent !== undefined) {
        // 根据 discount_percent 计算 deal_price
        finalDealPrice = originalPrice * (1 - Number(finalDiscountPercent) / 100)
      } else if (finalDealPrice !== undefined && finalDiscountPercent === undefined) {
        // 根据 deal_price 计算 discount_percent
        finalDiscountPercent = Math.round(
          ((originalPrice - Number(finalDealPrice)) / originalPrice) * 100
        )
      }
    }

    // 构建更新数据
    const updateData: any = {}
    if (body.title !== undefined) updateData.title = body.title
    if (body.deal_type !== undefined) updateData.deal_type = body.deal_type
    if (body.description !== undefined) updateData.description = body.description
    if (body.cover_image !== undefined) updateData.cover_image = body.cover_image
    if (body.images !== undefined) updateData.images = body.images
    if (body.original_price !== undefined) updateData.original_price = Number(body.original_price)
    if (finalDealPrice !== undefined) updateData.deal_price = finalDealPrice ? Number(finalDealPrice) : null
    if (finalDiscountPercent !== undefined) updateData.discount_percent = finalDiscountPercent || null
    if (body.currency !== undefined) updateData.currency = body.currency
    if (body.stock !== undefined) updateData.stock = body.stock
    if (body.condition_note !== undefined) updateData.condition_note = body.condition_note
    if (body.order_index !== undefined) updateData.order_index = body.order_index
    // MVP 稳定性修复：状态只允许 ON_SALE 和 OFF_SALE
    if (body.status !== undefined) {
      const validStatuses = ['ON_SALE', 'OFF_SALE']
      if (validStatuses.includes(body.status)) {
        updateData.status = body.status
      } else {
        // 不允许的状态值，忽略或转换为 OFF_SALE
        console.warn(`不允许的状态值: ${body.status}，忽略此字段`)
      }
      // 清空 scheduled_at（不再支持定时上架）
      updateData.scheduled_at = null
    }
    
    // MVP 稳定性修复：库存 = 0 时强制下架
    // 需要获取当前库存和新库存来判断
    let finalStock = body.stock
    if (finalStock === undefined) {
      // 如果没有更新库存，需要查询当前库存
      const { data: currentProduct } = await supabase
        .from('super_deal_products')
        .select('stock')
        .eq('id', params.id)
        .single()
      finalStock = currentProduct?.stock ?? 0
    }
    
    // 如果最终库存 = 0，强制设置状态为 OFF_SALE
    if (finalStock !== undefined && finalStock <= 0) {
      updateData.status = 'OFF_SALE'
      updateData.scheduled_at = null
    }
    
    // 如果尝试将状态设为 ON_SALE 但库存为 0，阻止操作
    if (body.status === 'ON_SALE' && finalStock <= 0) {
      return NextResponse.json(
        { data: null, error: '库存为 0 时无法上架商品，请先补充库存' },
        { status: 400 }
      )
    }

    // 检查是否有字段需要更新
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { data: null, error: '没有字段需要更新' },
        { status: 400 }
      )
    }

    // 更新超级特惠商品（必须检查返回行数）
    const { data: updatedDeals, error: updateError } = await supabase
      .from('super_deal_products')
      .update(updateData)
      .eq('id', params.id)
      .select()

    if (updateError) {
      console.error('更新超级特惠商品失败:', updateError)
      return NextResponse.json(
        { data: null, error: updateError.message },
        { status: 500 }
      )
    }

    // 强制检查：必须更新至少1行
    if (!updatedDeals || updatedDeals.length === 0) {
      return NextResponse.json(
        { data: null, error: '状态更新失败，未更新任何记录' },
        { status: 404 }
      )
    }

    const updatedDeal = updatedDeals[0]

    // 为商品计算derived_status（统一状态模型）
    const dealWithStatus = {
      ...updatedDeal,
      derived_status: getDerivedStatus({
        status: updatedDeal.status || 'OFF_SALE',
        stock: updatedDeal.stock || 0,
        scheduled_at: updatedDeal.scheduled_at || null
      })
    }

    return NextResponse.json({
      data: dealWithStatus,
      error: null
    })
  } catch (error: unknown) {
    console.error('更新超级特惠商品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

export async function DELETE(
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

    // 删除超级特惠商品
    const { error: deleteError } = await supabase
      .from('super_deal_products')
      .delete()
      .eq('id', params.id)

    if (deleteError) {
      console.error('删除超级特惠商品失败:', deleteError)
      return NextResponse.json(
        { data: null, error: deleteError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: { success: true },
      error: null
    })
  } catch (error: unknown) {
    console.error('删除超级特惠商品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

