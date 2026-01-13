// API 路由：管理员更新订单状态
// PUT /api/admin/orders/[orderId]/status
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * PUT /api/admin/orders/[orderId]/status
 * 更新订单状态（管理员专用）
 * 
 * 功能：
 * - 验证用户身份（Bearer Token）
 * - 验证管理员权限（profiles.is_admin = true）
 * - 调用 RPC 函数 update_order_status_with_rollback
 * - 支持状态流转和库存回滚
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    // 1. 检查必需的环境变量
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('[PUT /api/admin/orders/[orderId]/status] ERROR: 缺少 Supabase URL 或 Anon Key')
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
      console.error('[PUT /api/admin/orders/[orderId]/status] ERROR: 缺少 SUPABASE_SERVICE_ROLE_KEY')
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

    // 2. 从 URL 参数中获取 orderId
    const orderId = params.orderId

    if (!orderId || typeof orderId !== 'string' || orderId.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_ORDER_ID',
          message: '订单ID无效',
          data: null,
        },
        { status: 400 }
      )
    }

    // 3. 从请求头获取 Bearer Token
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

    // 4. 创建 Supabase 客户端（用于验证用户身份）
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 5. 验证 Token 并获取当前用户 ID
    const {
      data: { user },
      error: userError
    } = await supabaseAuth.auth.getUser(token)

    if (userError || !user) {
      console.error('[PUT /api/admin/orders/[orderId]/status] ERROR: 用户认证失败', userError?.message)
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

    // 6. 创建使用 Service Role Key 的客户端（用于数据库操作）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 7. 验证管理员权限
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single()

    if (profileError || !profile || !profile.is_admin) {
      console.error('[PUT /api/admin/orders/[orderId]/status] ERROR: 权限不足', profileError?.message)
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

    // 8. 解析请求体
    let body: { nextStatus: string }
    try {
      body = await request.json()
    } catch (parseError) {
      console.error('[PUT /api/admin/orders/[orderId]/status] ERROR: 请求体解析失败', parseError)
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '请求体格式错误',
          data: null,
        },
        { status: 400 }
      )
    }

    // 9. 验证请求数据
    if (!body.nextStatus || typeof body.nextStatus !== 'string') {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '订单状态不能为空',
          data: null,
        },
        { status: 400 }
      )
    }

    // 10. 调用 RPC 函数更新订单状态
    const { data: rpcResult, error: rpcError } = await supabase.rpc(
      'update_order_status_with_rollback',
      {
        p_order_id: orderId,
        p_next_status: body.nextStatus,
      }
    )

    if (rpcError) {
      console.error('[PUT /api/admin/orders/[orderId]/status] ERROR: RPC 调用失败', rpcError)
      return NextResponse.json(
        {
          success: false,
          code: 'ORDER_UPDATE_FAILED',
          message: '更新订单状态失败，请稍后重试',
          data: null,
        },
        { status: 500 }
      )
    }

    // 11. 处理 RPC 返回结果
    if (!rpcResult || !rpcResult.success) {
      const errorCode = rpcResult?.code || 'ORDER_UPDATE_FAILED'
      const errorMessage = rpcResult?.message || '更新订单状态失败'
      
      return NextResponse.json(
        {
          success: false,
          code: errorCode,
          message: errorMessage,
          data: rpcResult?.data || null,
        },
        { status: 400 }
      )
    }

    // 12. 返回成功响应
    return NextResponse.json(
      {
        success: true,
        data: rpcResult.data || {
          orderId: orderId,
          status: body.nextStatus,
        },
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    console.error('[PUT /api/admin/orders/[orderId]/status] ERROR: 未预期的错误', error)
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

