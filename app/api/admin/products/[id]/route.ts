// Admin API 路由：商品管理（单个）
// PATCH /api/admin/products/[id] - 更新商品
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

    const productId = params.id
    const body = await request.json()

    // 构建更新对象（只包含提供的字段）
    const updateData: any = {}
    
    // 基础字段
    if (body.name !== undefined) updateData.name = body.name
    if (body.description !== undefined) updateData.description = body.description
    if (body.category_id !== undefined) updateData.category_id = body.category_id
    if (body.brand !== undefined) updateData.brand = body.brand
    if (body.price_original !== undefined) updateData.price_original = body.price_original
    if (body.price_current !== undefined) updateData.price_current = body.price_current
    if (body.stock !== undefined) updateData.stock = body.stock
    if (body.status !== undefined) {
      // 验证状态值
      const validStatuses = ['ON_SALE', 'OFF_SALE', 'SOLD_OUT', 'SCHEDULED']
      if (validStatuses.includes(body.status)) {
        updateData.status = body.status
        
        // 如果状态是SCHEDULED，必须提供scheduled_at
        if (body.status === 'SCHEDULED') {
          if (!body.scheduled_at) {
            return NextResponse.json(
              { data: null, error: '定时上架必须填写上架时间' },
              { status: 400 }
            )
          }
          updateData.scheduled_at = body.scheduled_at
        } else {
          // 非SCHEDULED状态，清空scheduled_at
          updateData.scheduled_at = null
        }
      }
    }
    if (body.scheduled_at !== undefined && body.status === 'SCHEDULED') {
      updateData.scheduled_at = body.scheduled_at
    }
    
    // 图片字段
    // 优先使用 image_url（兼容旧字段），其次使用 main_image_url（新字段）
    if (body.image_url !== undefined) {
      updateData.image_url = body.image_url || null
      // 如果 main_image_url 未设置，也更新 main_image_url
      if (body.main_image_url === undefined) {
        updateData.main_image_url = body.image_url || null
      }
    }
    if (body.main_image_url !== undefined) {
      updateData.main_image_url = body.main_image_url || null
      // 如果 image_url 未设置，也更新 image_url（兼容旧字段）
      if (body.image_url === undefined) {
        updateData.image_url = body.main_image_url || null
      }
    }
    if (body.gallery !== undefined) {
      // 确保 gallery 是有效的 JSONB 数组
      if (Array.isArray(body.gallery)) {
        updateData.gallery = body.gallery
      } else {
        updateData.gallery = []
      }
    }

    // 更新商品
    const { data: updatedProduct, error: updateError } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', productId)
      .select()
      .single()

    if (updateError) {
      console.error('更新商品失败:', updateError)
      return NextResponse.json(
        { data: null, error: updateError.message },
        { status: 500 }
      )
    }

    if (!updatedProduct) {
      return NextResponse.json(
        { data: null, error: '商品不存在' },
        { status: 404 }
      )
    }

    // 为商品计算derived_status（统一状态模型）
    const productWithStatus = {
      ...updatedProduct,
      derived_status: getDerivedStatus({
        status: updatedProduct.status,
        stock: updatedProduct.stock,
        scheduled_at: updatedProduct.scheduled_at
      })
    }

    return NextResponse.json({
      data: productWithStatus,
      error: null
    })
  } catch (error: unknown) {
    console.error('更新商品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

