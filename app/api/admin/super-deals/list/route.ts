// Admin API 路由：超级特惠管理 - 获取列表
// GET /api/admin/super-deals/list
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'

export async function GET(request: NextRequest) {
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

    // 查询所有超级特惠，JOIN products 表获取商品信息，按 order_index 排序
    const { data, error } = await supabase
      .from('super_deals')
      .select(`
        id,
        product_id,
        deal_type,
        discount_percent,
        order_index,
        is_active,
        created_at,
        product:products!product_id (
          id,
          name,
          image_url,
          price_current,
          price_original
        )
      `)
      .order('order_index', { ascending: true, nullsFirst: false })

    if (error) {
      console.error('[SuperDealsAdmin] query error:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    console.log('[SuperDealsAdmin] loaded', (data || []).length, 'deals')

    return NextResponse.json({
      data: data || [],
      error: null
    })
  } catch (error: unknown) {
    console.error('获取超级特惠失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

