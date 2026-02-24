// Admin API 路由：今日特价管理 - 删除
// DELETE /api/admin/daily-deals/delete/[id]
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

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // 删除今日特价（使用新的 daily_deals 表）
    const { error: deleteError } = await supabase
      .from('daily_deals')
      .delete()
      .eq('id', params.id)

    if (deleteError) {
      console.error('删除今日特价失败:', deleteError)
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
    console.error('删除今日特价失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}


