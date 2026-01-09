// Admin API 路由：超级特惠管理 - 更新
// PUT /api/admin/super-deals/update/[id]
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

    // 如果更新了 product_id，检查新商品是否已经存在于超级特惠中
    if (body.product_id !== undefined) {
      // 先获取当前记录
      const { data: currentDeal } = await supabase
        .from('super_deals')
        .select('product_id')
        .eq('id', params.id)
        .single()

      // 如果 product_id 改变了，需要检查新商品是否已存在
      if (currentDeal && currentDeal.product_id !== body.product_id) {
        const { data: existingDeal } = await supabase
          .from('super_deals')
          .select('id')
          .eq('product_id', body.product_id)
          .single()

        if (existingDeal) {
          return NextResponse.json(
            { data: null, error: '该商品已经存在于超级特惠中，一个商品只能属于一个分类' },
            { status: 400 }
          )
        }
      }
    }

    // 构建更新数据
    const updateData: any = {}
    if (body.product_id !== undefined) updateData.product_id = body.product_id
    if (body.deal_type !== undefined) updateData.deal_type = body.deal_type
    if (body.discount_percent !== undefined) updateData.discount_percent = body.discount_percent
    if (body.order_index !== undefined) updateData.order_index = body.order_index
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    // 更新超级特惠
    const { data: updatedDeal, error: updateError } = await supabase
      .from('super_deals')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .single()

    if (updateError) {
      console.error('更新超级特惠失败:', updateError)
      return NextResponse.json(
        { data: null, error: updateError.message },
        { status: 500 }
      )
    }

    if (!updatedDeal) {
      return NextResponse.json(
        { data: null, error: '超级特惠不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      data: updatedDeal,
      error: null
    })
  } catch (error: unknown) {
    console.error('更新超级特惠失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

