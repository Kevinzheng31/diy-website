// Admin API 路由：轮播管理（单个）
// PUT /api/admin/banners/[id] - 更新轮播
// DELETE /api/admin/banners/[id] - 删除轮播
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import type { UpdateBannerInput } from '@/types/homeContent'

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

    const bannerId = params.id
    const body: UpdateBannerInput = await request.json()

    // 构建更新对象（只包含提供的字段）
    const updateData: any = {}
    if (body.title !== undefined) updateData.title = body.title
    if (body.subtitle !== undefined) updateData.subtitle = body.subtitle
    if (body.image_url !== undefined) updateData.image_url = body.image_url
    if (body.link_url !== undefined) updateData.link_url = body.link_url
    if (body.order_index !== undefined) updateData.order_index = body.order_index
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.start_time !== undefined) updateData.start_time = body.start_time
    if (body.end_time !== undefined) updateData.end_time = body.end_time

    // 更新轮播
    const { data: updatedBanner, error: updateError } = await supabase
      .from('banners')
      .update(updateData)
      .eq('id', bannerId)
      .select()
      .single()

    if (updateError) {
      console.error('更新轮播失败:', updateError)
      return NextResponse.json(
        { data: null, error: updateError.message },
        { status: 500 }
      )
    }

    if (!updatedBanner) {
      return NextResponse.json(
        { data: null, error: '轮播不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      data: updatedBanner,
      error: null
    })
  } catch (error: unknown) {
    console.error('更新轮播失败:', error)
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

    const bannerId = params.id

    // 删除轮播
    const { error: deleteError } = await supabase
      .from('banners')
      .delete()
      .eq('id', bannerId)

    if (deleteError) {
      console.error('删除轮播失败:', deleteError)
      return NextResponse.json(
        { data: null, error: deleteError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: { id: bannerId },
      error: null
    })
  } catch (error: unknown) {
    console.error('删除轮播失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

