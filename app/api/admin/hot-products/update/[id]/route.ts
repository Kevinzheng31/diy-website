// Admin API 路由：热销产品管理 - 更新
// PUT /api/admin/hot-products/update/[id]
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import type { CreateHotProductInput } from '@/types/homeContent'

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

    const id = params.id

    // 先检查记录是否存在，并获取关联商品信息
    const { data: existingHotProduct, error: checkError } = await supabase
      .from('home_hot_products')
      .select('id, product_id, is_active')
      .eq('id', id)
      .single()

    if (checkError || !existingHotProduct) {
      return NextResponse.json(
        { data: null, error: '热销产品不存在' },
        { status: 404 }
      )
    }

    // 解析请求体
    const body: Partial<CreateHotProductInput> = await request.json()

    // P0 约束：如果要启用 is_active，需要检查关联商品的 status
    const willBeActive = body.is_active !== undefined ? body.is_active : existingHotProduct.is_active
    const productIdToCheck = body.product_id || existingHotProduct.product_id
    
    if (willBeActive) {
      const { data: linkedProduct, error: linkedError } = await supabase
        .from('products')
        .select('id, name, is_active, stock')
        .eq('id', productIdToCheck)
        .single()

      if (linkedError || !linkedProduct) {
        return NextResponse.json(
          { data: null, error: '关联商品不存在' },
          { status: 400 }
        )
      }

      if (!linkedProduct.is_active || Number(linkedProduct.stock || 0) <= 0) {
        return NextResponse.json(
          { data: null, error: `该商品未满足上架条件（is_active=${linkedProduct.is_active}, stock=${linkedProduct.stock}），无法启用热门推荐。请先确保商品已上架且库存大于 0。` },
          { status: 400 }
        )
      }
    }

    // 如果更新了 product_id，验证商品是否存在
    if (body.product_id) {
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

      // 检查新商品是否已经存在于热销产品列表中（排除当前记录）
      const { data: existingWithSameProduct } = await supabase
        .from('home_hot_products')
        .select('id')
        .eq('product_id', body.product_id)
        .neq('id', id)
        .single()

      if (existingWithSameProduct) {
        return NextResponse.json(
          { data: null, error: '该商品已在热销产品列表中' },
          { status: 400 }
        )
      }
    }

    // 构建更新数据（只包含提供的字段）
    const updateData: Record<string, unknown> = {}
    if (body.product_id !== undefined) updateData.product_id = body.product_id
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.order_index !== undefined) updateData.order_index = body.order_index

    // 如果没有需要更新的字段，直接返回
    if (Object.keys(updateData).length === 0) {
      const { data: currentData } = await supabase
        .from('home_hot_products')
        .select('*')
        .eq('id', id)
        .single()

      return NextResponse.json({
        data: currentData,
        error: null
      })
    }

    // 更新热销产品
    const { data: updatedHotProduct, error: updateError } = await supabase
      .from('home_hot_products')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      console.error('更新热销产品失败:', updateError)
      // 处理 UNIQUE 约束错误
      if (updateError.code === '23505') {
        return NextResponse.json(
          { data: null, error: '该商品已在热销产品列表中' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { data: null, error: updateError.message },
        { status: 500 }
      )
    }

    if (!updatedHotProduct) {
      return NextResponse.json(
        { data: null, error: '热销产品不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      data: updatedHotProduct,
      error: null
    })
  } catch (error: unknown) {
    console.error('更新热销产品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

