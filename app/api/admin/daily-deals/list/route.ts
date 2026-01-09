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

    // 查询所有今日特价，JOIN products 表获取商品信息，按 order_index 排序
    // 注意：兼容 sort 字段（如果 order_index 不存在）
    const { data, error } = await supabase
      .from('home_daily_deals')
      .select(`
        id,
        product_id,
        order_index,
        sort,
        is_active,
        start_at,
        end_at,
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
      console.error('[DailyDealsAdmin] query error:', error)
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 }
      )
    }

    // 统一字段名：如果使用 sort，转换为 order_index
    const normalizedData = (data || []).map((item: any) => ({
      ...item,
      order_index: item.order_index ?? item.sort ?? 0,
    }))

    console.log('[DailyDealsAdmin] loaded', normalizedData.length, 'deals')

    return NextResponse.json({
      data: normalizedData,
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
