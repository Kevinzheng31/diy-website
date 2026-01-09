// Admin API 路由：超级特惠管理 - 创建
// POST /api/admin/super-deals/create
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

    console.log('[SuperDealsAdmin] create payload:', body)

    // 验证必填字段
    if (!body.product_id) {
      return NextResponse.json(
        { data: null, error: '商品ID为必填项' },
        { status: 400 }
      )
    }

    if (!body.deal_type) {
      return NextResponse.json(
        { data: null, error: '特惠类型为必填项' },
        { status: 400 }
      )
    }

    // 验证 deal_type 必须是三种类型之一
    const validTypes = ['used', 'like_new', 'new_deal']
    if (!validTypes.includes(body.deal_type)) {
      return NextResponse.json(
        { data: null, error: `特惠类型必须是以下之一: ${validTypes.join(', ')}` },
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

    // 检查商品是否已经存在于超级特惠中（唯一约束）
    const { data: existingDeal, error: checkError } = await supabase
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

    // 创建超级特惠
    const insertData = {
      product_id: body.product_id,
      deal_type: body.deal_type,
      discount_percent: body.discount_percent || null,
      order_index: body.order_index ?? 0,
      is_active: body.is_active !== undefined ? body.is_active : true,
    }

    const { data: newDeal, error: insertError } = await supabase
      .from('super_deals')
      .insert(insertData)
      .select()
      .single()

    if (insertError) {
      console.error('创建超级特惠失败:', insertError)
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
    console.error('创建超级特惠失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

