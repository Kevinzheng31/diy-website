// Admin API 路由：新品上市管理 - 创建
// POST /api/admin/new-products/create
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import type { CreateNewProductInput } from '@/types/homeContent'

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

    // 统一使用 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_URL
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error('[AdminAPI] Missing environment variables:', {
        hasUrl: !!supabaseUrl,
        hasServiceKey: !!supabaseServiceRoleKey,
      })
      return NextResponse.json(
        { data: null, error: '服务器配置错误' },
        { status: 500 }
      )
    }

    // 诊断日志：确认使用的 Supabase URL
    console.log('[AdminAPI] SUPABASE_URL:', supabaseUrl)
    console.log('[AdminAPI] Service Role Key exists:', !!supabaseServiceRoleKey)

    // 确保 Service Role 使用同一库
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 解析请求体
    const body: CreateNewProductInput = await request.json()

    // 验证必填字段
    if (!body.product_id) {
      return NextResponse.json(
        { data: null, error: '商品ID为必填项' },
        { status: 400 }
      )
    }

    // 诊断日志：查询前的信息
    console.log('[AdminAPI] checking product:', body.product_id)
    console.log('[AdminAPI] product_id type:', typeof body.product_id)
    console.log('[AdminAPI] product_id length:', body.product_id?.length)

    // 验证商品是否存在，并获取上下架状态（统一用 is_active）
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name, is_active')
      .eq('id', body.product_id)
      .single()

    // 诊断日志：查询结果
    console.log('[AdminAPI] product query result:', {
      product: product,
      error: productError ? {
        message: productError.message,
        code: productError.code,
        hint: productError.hint,
        details: productError.details,
      } : null,
      hasProduct: !!product,
    })

    if (productError || !product) {
      console.error('[AdminAPI] Product not found:', {
        product_id: body.product_id,
        error: productError,
      })
      return NextResponse.json(
        { data: null, error: '商品不存在' },
        { status: 400 }
      )
    }

    // P0 约束：只有已上架（is_active !== false）的商品才能启用新品上市
    const isActive = body.is_active !== undefined ? body.is_active : true
    if (isActive && (product as { is_active?: boolean }).is_active === false) {
      return NextResponse.json(
        { data: null, error: '该商品已下架，无法加入新品上市。请先将商品设为「上架」后再添加。' },
        { status: 400 }
      )
    }

    // 检查商品是否已经存在于新品列表中（UNIQUE约束会处理，但提前检查可以返回更友好的错误）
    const { data: existingNewProduct } = await supabase
      .from('home_new_products')
      .select('id')
      .eq('product_id', body.product_id)
      .single()

    if (existingNewProduct) {
      return NextResponse.json(
        { data: null, error: '该商品已在新品列表中' },
        { status: 400 }
      )
    }

    // 如果没有指定 order_index，自动设置为最大值 + 1
    let orderIndex = body.order_index
    if (orderIndex === undefined) {
      const { data: maxNewProduct } = await supabase
        .from('home_new_products')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1)
        .single()

      orderIndex = maxNewProduct ? (maxNewProduct.order_index || 0) + 1 : 0
    }

    // 创建新品
    const { data: newNewProduct, error: insertError } = await supabase
      .from('home_new_products')
      .insert({
        product_id: body.product_id,
        is_active: body.is_active !== undefined ? body.is_active : true,
        order_index: orderIndex,
      })
      .select()
      .single()

    if (insertError) {
      console.error('创建新品失败:', insertError)
      // 处理 UNIQUE 约束错误
      if (insertError.code === '23505') {
        return NextResponse.json(
          { data: null, error: '该商品已在新品列表中' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { data: null, error: insertError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: newNewProduct,
      error: null
    }, { status: 201 })
  } catch (error: unknown) {
    console.error('创建新品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

