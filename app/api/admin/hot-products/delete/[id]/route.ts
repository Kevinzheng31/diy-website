// Admin API 路由：热销产品管理 - 删除
// DELETE /api/admin/hot-products/delete/[id]
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'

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

    // 先检查记录是否存在
    const { data: existingHotProduct, error: checkError } = await supabase
      .from('home_hot_products')
      .select('id')
      .eq('id', id)
      .single()

    if (checkError || !existingHotProduct) {
      return NextResponse.json(
        { data: null, error: '热销产品不存在' },
        { status: 404 }
      )
    }

    // 删除热销产品
    const { error: deleteError } = await supabase
      .from('home_hot_products')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('删除热销产品失败:', deleteError)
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
    console.error('删除热销产品失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

