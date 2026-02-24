// Admin API 路由：今日特价管理 - 获取列表
// GET /api/admin/daily-deals/list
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

    // 查询所有今日特价，JOIN products 表获取商品信息，按 sort_order 排序
    // 使用新的 daily_deals 表（包含独立价格字段）
    const { data, error } = await supabase
      .from('daily_deals')
      .select(`
        id,
        product_id,
        original_price,
        deal_price,
        discount_percent,
        saved_amount,
        sort_order,
        is_active,
        start_at,
        end_at,
        created_at,
        updated_at,
        product:products!product_id (
          id,
          name,
          image_url
        )
      `)
      .order('sort_order', { ascending: true, nullsFirst: false })

    if (error) {
      console.error('[DailyDealsAdmin] query error:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    console.log('[DailyDealsAdmin] loaded', (data || []).length, 'deals')

    return NextResponse.json({
      data: data || [],
      error: null
    })
  } catch (error: unknown) {
    console.error('获取今日特价失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}
