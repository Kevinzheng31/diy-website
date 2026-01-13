// API 路由：管理员获取所有订单列表
// GET /api/admin/orders
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * GET /api/admin/orders
 * 获取所有订单列表（管理员专用）
 * 
 * 功能：
 * - 验证用户身份（Bearer Token）
 * - 验证管理员权限（profiles.is_admin = true）
 * - 查询所有订单（不限制用户）
 * - 关联查询用户邮箱（从 profiles）
 * - 返回订单列表
 */
export async function GET(request: NextRequest) {
  try {
    // 1. 检查必需的环境变量
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('[GET /api/admin/orders] ERROR: 缺少 Supabase URL 或 Anon Key')
      return NextResponse.json(
        { 
          success: false, 
          code: 'SERVER_ERROR',
          message: 'Server misconfigured: missing Supabase credentials',
          data: null,
        },
        { status: 500 }
      )
    }

    if (!supabaseServiceRoleKey) {
      console.error('[GET /api/admin/orders] ERROR: 缺少 SUPABASE_SERVICE_ROLE_KEY')
      return NextResponse.json(
        { 
          success: false, 
          code: 'SERVER_ERROR',
          message: 'Server misconfigured: missing service role key',
          data: null,
        },
        { status: 500 }
      )
    }

    // 2. 从请求头获取 Bearer Token
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          code: 'UNAUTHORIZED',
          message: '缺少认证 token',
          data: null,
        },
        { status: 401 }
      )
    }

    // 3. 创建 Supabase 客户端（用于验证用户身份）
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 4. 验证 Token 并获取当前用户 ID
    const {
      data: { user },
      error: userError
    } = await supabaseAuth.auth.getUser(token)

    if (userError || !user) {
      console.error('[GET /api/admin/orders] ERROR: 用户认证失败', userError?.message)
      return NextResponse.json(
        {
          success: false,
          code: 'UNAUTHORIZED',
          message: '认证失败，请重新登录',
          data: null,
        },
        { status: 401 }
      )
    }

    const userId = user.id

    // 5. 创建使用 Service Role Key 的客户端（用于数据库操作）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 6. 验证管理员权限
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single()

    if (profileError || !profile || !profile.is_admin) {
      console.error('[GET /api/admin/orders] ERROR: 权限不足', profileError?.message)
      return NextResponse.json(
        {
          success: false,
          code: 'FORBIDDEN',
          message: '无权限访问',
          data: null,
        },
        { status: 403 }
      )
    }

    // 7. 查询所有订单
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, user_id, status, total_amount, created_at, shipping_name, shipping_phone, shipping_address')
      .order('created_at', { ascending: false })

    if (ordersError) {
      console.error('[GET /api/admin/orders] ERROR: 查询订单失败', ordersError)
      return NextResponse.json(
        {
          success: false,
          code: 'QUERY_FAILED',
          message: '获取订单列表失败，请稍后重试',
          data: null,
        },
        { status: 500 }
      )
    }

    // 8. 获取所有用户邮箱（批量查询 profiles）
    const userIds = [...new Set((orders || []).map((order: any) => order.user_id).filter(Boolean))]
    let emailMap = new Map<string, string>()
    
    if (userIds.length > 0) {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email')
        .in('id', userIds)

      if (!profilesError && profiles) {
        profiles.forEach((profile: any) => {
          if (profile.email) {
            emailMap.set(profile.id, profile.email)
          }
        })
      }
    }

    // 9. 格式化返回数据
    const formattedOrders = (orders || []).map((order: any) => ({
      id: order.id,
      user_id: order.user_id,
      user_email: order.user_id ? emailMap.get(order.user_id) || null : null,
      status: order.status,
      total_amount: order.total_amount,
      created_at: order.created_at,
      shipping_name: order.shipping_name,
      shipping_phone: order.shipping_phone,
      shipping_address: order.shipping_address,
    }))

    // 9. 返回订单列表
    return NextResponse.json(
      {
        success: true,
        data: {
          orders: formattedOrders,
          total: formattedOrders.length,
        },
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    console.error('[GET /api/admin/orders] ERROR: 未预期的错误', error)
    const err = error as { message?: string }
    return NextResponse.json(
      {
        success: false,
        code: 'SERVER_ERROR',
        message: '服务器错误，请稍后再试',
        data: null,
      },
      { status: 500 }
    )
  }
}

