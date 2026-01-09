// API 路由：更新订单状态
// PATCH /api/orders/[orderId]/status
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateStatusTransition, type OrderStatus, ALL_ORDER_STATUSES } from '@/utils/orderStatus'

// 请求体类型定义
interface UpdateStatusRequest {
  newStatus: OrderStatus
}

/**
 * PATCH /api/orders/[orderId]/status
 * 更新订单状态接口
 * 
 * 功能：
 * - 验证用户身份（Bearer Token）
 * - 验证订单归属（只能修改自己的订单）
 * - 验证状态流转规则（是否允许此状态变更）
 * - 更新数据库中的订单状态
 * - 返回更新结果
 * 
 * 安全要求：
 * - 必须提供有效的 Bearer Token
 * - 只能修改当前登录用户自己的订单
 * - 必须符合状态流转规则
 * - 普通用户只能执行允许的操作（取消订单、确认收货）
 * - 管理员权限（预留，暂时与普通用户相同）
 * 
 * 权限控制：
 * - 普通用户允许：
 *   - pending → cancelled（取消未支付订单）
 *   - shipped → completed（确认收货）
 * - 管理员允许（TODO：未来扩展）：
 *   - 所有符合业务规则的状态变更
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    // 1. 检查必需的环境变量
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('[PATCH /api/orders/[orderId]/status] ERROR: 缺少 Supabase URL 或 Anon Key')
      return NextResponse.json(
        { success: false, message: 'Server misconfigured: missing Supabase credentials' },
        { status: 500 }
      )
    }

    if (!supabaseServiceRoleKey) {
      console.error('[PATCH /api/orders/[orderId]/status] ERROR: 缺少 SUPABASE_SERVICE_ROLE_KEY')
      return NextResponse.json(
        { success: false, message: 'Server misconfigured: missing service role key' },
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
          message: '订单ID无效'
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
          message: '缺少认证 token'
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
      console.error('[PATCH /api/orders/[orderId]/status] ERROR: 用户认证失败', userError?.message)
      return NextResponse.json(
        {
          success: false,
          code: 'UNAUTHORIZED',
          message: '认证失败，请重新登录'
        },
        { status: 401 }
      )
    }

    const userId = user.id

    // 6. 解析请求体
    let body: UpdateStatusRequest
    try {
      body = await request.json()
    } catch (parseError) {
      console.error('[PATCH /api/orders/[orderId]/status] ERROR: 解析请求体失败', parseError)
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_REQUEST',
          message: '请求体格式错误，请提供 JSON 格式的 { newStatus: string }'
        },
        { status: 400 }
      )
    }

    // 7. 验证请求体
    if (!body.newStatus || typeof body.newStatus !== 'string') {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_STATUS',
          message: '请求体必须包含 newStatus 字段（字符串）'
        },
        { status: 400 }
      )
    }

    // 8. 验证 newStatus 是否为有效的订单状态
    if (!ALL_ORDER_STATUSES.includes(body.newStatus as OrderStatus)) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_STATUS',
          message: `无效的订单状态: ${body.newStatus}`
        },
        { status: 400 }
      )
    }

    const newStatus = body.newStatus as OrderStatus

    // 9. 创建使用 Service Role Key 的客户端（用于数据库操作）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 10. 查询订单（确保只能修改当前用户的订单）
    // 关键安全点：同时检查 orderId 和 user_id，防止越权访问
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, status')
      .eq('id', orderId)
      .eq('user_id', userId)  // 🔒 安全：确保只能修改自己的订单
      .single()

    // 11. 处理订单查询结果
    if (orderError || !orderData) {
      // 订单不存在或不属于当前用户，返回 404
      console.log('[PATCH /api/orders/[orderId]/status] 订单未找到或无权限', {
        orderId,
        userId,
        error: orderError?.message
      })
      return NextResponse.json(
        {
          success: false,
          code: 'ORDER_NOT_FOUND',
          message: '订单不存在或无权限访问'
        },
        { status: 404 }
      )
    }

    const currentStatus = orderData.status as OrderStatus

    // 12. 验证状态流转规则
    // TODO: 未来可以从用户角色判断是否为管理员
    // 暂时所有用户都按照普通用户权限处理
    const isAdmin = false  // 预留：未来可以从数据库查询用户角色

    const validation = validateStatusTransition(currentStatus, newStatus, isAdmin)

    if (!validation.allowed) {
      console.log('[PATCH /api/orders/[orderId]/status] 状态流转验证失败', {
        orderId,
        currentStatus,
        newStatus,
        reason: validation.reason
      })
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_STATUS_TRANSITION',
          message: validation.reason || '该状态不允许执行此操作'
        },
        { status: 400 }
      )
    }

    // 13. 更新订单状态
    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)
      .eq('user_id', userId)  // 双重检查，确保安全
      .select('id, status')
      .single()

    if (updateError || !updatedOrder) {
      console.error('[PATCH /api/orders/[orderId]/status] ERROR: 更新订单状态失败', updateError)
      return NextResponse.json(
        {
          success: false,
          message: '更新订单状态失败，请稍后重试'
        },
        { status: 500 }
      )
    }

    // 14. 返回成功响应
    console.log('[PATCH /api/orders/[orderId]/status] 订单状态更新成功', {
      orderId,
      fromStatus: currentStatus,
      toStatus: newStatus,
      userId
    })

    return NextResponse.json(
      {
        success: true,
        message: '订单状态已更新',
        status: newStatus
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    // 捕获所有未预期的错误，确保 API 一定返回响应
    console.error('[PATCH /api/orders/[orderId]/status] ERROR: 未预期的错误', error)
    const err = error as { message?: string }
    return NextResponse.json(
      {
        success: false,
        message: '服务器错误，请稍后再试'
      },
      { status: 500 }
    )
  }
}

