// Admin API 路由：今日特价管理（单个）
// PATCH /api/admin/featured-deals/[id] - 更新今日特价
// DELETE /api/admin/featured-deals/[id] - 删除今日特价
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import type { CreateFeaturedDealInput } from '@/types/homeContent'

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

    // 解析请求体
    const body: Partial<CreateFeaturedDealInput> = await request.json()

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
    }

    // 构建更新数据（只包含提供的字段）
    const updateData: Record<string, unknown> = {}
    if (body.product_id !== undefined) updateData.product_id = body.product_id
    if (body.discount_percent !== undefined) updateData.discount_percent = body.discount_percent || null
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.start_time !== undefined) updateData.start_time = body.start_time || null
    if (body.end_time !== undefined) updateData.end_time = body.end_time || null
    if (body.order_index !== undefined) updateData.order_index = body.order_index

    // 更新今日特价
    const { data: updatedDeal, error: updateError } = await supabase
      .from('featured_deals')
      .update(updateData)
      .eq('id', id)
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

    // 删除今日特价
    const { error: deleteError } = await supabase
      .from('featured_deals')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('删除今日特价失败:', deleteError)
      return NextResponse.json(
        { data: null, error: deleteError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: { id },
      error: null
    })
  } catch (error: unknown) {
    console.error('删除今日特价失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

// 类型导入（需要在文件顶部）
import type { CreateFeaturedDealInput } from '@/types/homeContent'

