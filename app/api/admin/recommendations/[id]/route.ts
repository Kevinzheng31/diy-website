// Admin API 路由：装机推荐管理 - 更新和删除
// PUT /api/admin/recommendations/[id] - 更新推荐
// DELETE /api/admin/recommendations/[id] - 软删除推荐（is_active=false）
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'

export interface UpdateRecommendBuildInput {
  title?: string
  subtitle?: string
  description?: string
  cover_image?: string
  price?: number
  order_index?: number
  is_active?: boolean
  spec?: Record<string, string>
}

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

    const { id } = params

    // 解析请求体
    const body: UpdateRecommendBuildInput = await request.json()

    // 调试日志：检查接收到的原始 body
    console.log('[BUILD SPEC] Admin PUT - Received body:', {
      id,
      hasSpec: 'spec' in body,
      spec: body.spec,
      specType: typeof body.spec,
      specIsObject: body.spec && typeof body.spec === 'object',
      specKeys: body.spec && typeof body.spec === 'object' ? Object.keys(body.spec) : [],
      specStringified: body.spec ? JSON.stringify(body.spec) : 'null'
    })

    // 验证 title 不为空（如果提供了）
    if (body.title !== undefined && body.title.trim() === '') {
      return NextResponse.json(
        { data: null, error: '标题不能为空' },
        { status: 400 }
      )
    }

    // 验证 order_index 为整数（如果提供了）
    if (body.order_index !== undefined && !Number.isInteger(body.order_index)) {
      return NextResponse.json(
        { data: null, error: '排序索引必须为整数' },
        { status: 400 }
      )
    }

    // 验证 price 为非负数（如果提供了）
    if (body.price !== undefined && (typeof body.price !== 'number' || body.price < 0)) {
      return NextResponse.json(
        { data: null, error: '价格必须为非负数' },
        { status: 400 }
      )
    }

    // 构建更新数据
    const updateData: any = {}
    if (body.title !== undefined) updateData.title = body.title.trim()
    if (body.subtitle !== undefined) updateData.subtitle = body.subtitle?.trim() || null
    if (body.description !== undefined) updateData.description = body.description?.trim() || null
    if (body.cover_image !== undefined) updateData.cover_image = body.cover_image?.trim() || null
    if (body.price !== undefined) updateData.price = body.price
    if (body.order_index !== undefined) updateData.order_index = body.order_index
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    
    // 处理 spec 字段：确保正确写入 JSONB
    // 注意：即使 spec 是空对象，也要写入（不要跳过）
    if (body.spec !== undefined) {
      // 确保 spec 是一个对象（不是 null 或 undefined）
      if (body.spec && typeof body.spec === 'object' && !Array.isArray(body.spec)) {
        // 过滤掉空值，只保留非空字符串值
        const cleanedSpec: Record<string, string> = {}
        Object.entries(body.spec).forEach(([key, value]) => {
          // 只保存非空字符串值
          if (value && typeof value === 'string' && value.trim() !== '') {
            cleanedSpec[key] = value.trim()
          }
        })
        // 确保 spec 是纯对象，Supabase 会自动序列化为 JSONB
        updateData.spec = cleanedSpec
      } else {
        // 如果 spec 不是有效对象，设置为空对象
        updateData.spec = {}
      }
      
      // 调试日志：检查写入数据库之前的 spec 值
      console.log('[BUILD SPEC] Admin PUT - Before writing to DB:', {
        id,
        specFromBody: body.spec,
        specCleaned: updateData.spec,
        specType: typeof updateData.spec,
        specIsObject: typeof updateData.spec === 'object',
        specKeys: Object.keys(updateData.spec),
        specKeysLength: Object.keys(updateData.spec).length,
        specValues: Object.values(updateData.spec),
        specStringified: JSON.stringify(updateData.spec)
      })
    } else {
      // 如果 body.spec 是 undefined，说明前端没有发送 spec 字段
      console.log('[BUILD SPEC] Admin PUT - spec is undefined in body, skipping update')
    }

    // 调试日志：检查要写入的数据
    console.log('[BUILD SPEC] Admin PUT - Update data to write:', {
      id,
      updateData,
      hasSpec: 'spec' in updateData,
      specInUpdateData: updateData.spec,
      specStringified: updateData.spec ? JSON.stringify(updateData.spec) : 'null'
    })

    // 更新推荐
    const { data: updatedBuild, error: updateError } = await supabase
      .from('home_recommend_builds')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    // 调试日志：检查更新后的数据
    if (updatedBuild) {
      console.log('[BUILD SPEC] Admin PUT - After update (from DB):', {
        id: updatedBuild.id,
        spec: updatedBuild.spec,
        specType: typeof updatedBuild.spec,
        specIsNull: updatedBuild.spec === null,
        specIsUndefined: updatedBuild.spec === undefined,
        specKeys: updatedBuild.spec && typeof updatedBuild.spec === 'object' ? Object.keys(updatedBuild.spec) : [],
        specValues: updatedBuild.spec && typeof updatedBuild.spec === 'object' ? Object.values(updatedBuild.spec) : [],
        specStringified: updatedBuild.spec ? JSON.stringify(updatedBuild.spec) : 'null'
      })
    }

    if (updateError) {
      console.error('[BUILD SPEC] Admin PUT - Update error:', {
        error: updateError,
        message: updateError.message,
        details: updateError.details,
        hint: updateError.hint
      })
    }

    if (updateError) {
      console.error('更新推荐失败:', updateError)
      return NextResponse.json(
        { data: null, error: updateError.message },
        { status: 500 }
      )
    }

    if (!updatedBuild) {
      return NextResponse.json(
        { data: null, error: '推荐不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      data: updatedBuild,
      error: null
    })
  } catch (error: unknown) {
    console.error('更新推荐失败:', error)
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

    const { id } = params

    // 软删除：只设置 is_active = false，不物理删除记录
    const { data: deletedBuild, error: deleteError } = await supabase
      .from('home_recommend_builds')
      .update({ is_active: false })
      .eq('id', id)
      .select()
      .single()

    if (deleteError) {
      console.error('删除推荐失败:', deleteError)
      return NextResponse.json(
        { data: null, error: deleteError.message },
        { status: 500 }
      )
    }

    if (!deletedBuild) {
      return NextResponse.json(
        { data: null, error: '推荐不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      data: { id: deletedBuild.id, message: '已软删除（is_active=false）' },
      error: null
    })
  } catch (error: unknown) {
    console.error('删除推荐失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

