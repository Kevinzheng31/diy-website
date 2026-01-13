// API 路由：更新订单状态
// PUT /api/orders/[orderId]/status
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateStatusTransition, type OrderStatus, ALL_ORDER_STATUSES } from '@/utils/orderStatus'

// 请求体类型定义
interface UpdateStatusRequest {
  nextStatus: OrderStatus
}

/**
 * PUT /api/orders/[orderId]/status
 * 更新订单状态接口（最小闭环）
 * 
 * 功能：
 * - 验证用户身份（Bearer Token）
 * - 验证订单归属（订单所有者或 admin）
 * - 验证状态流转规则（强约束）
 * - 更新订单状态
 * - 如需回滚库存（pending → cancelled），执行原子回滚
 * - 返回更新结果
 * 
 * 状态流转规则：
 * - pending → paid ✅
 * - pending → cancelled ✅（需回滚库存）
 * - paid → cancelled ❌
 * - cancelled → 任意 ❌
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
      console.error('[PUT /api/orders/[orderId]/status] ERROR: 缺少 Supabase URL 或 Anon Key')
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
      console.error('[PUT /api/orders/[orderId]/status] ERROR: 缺少 SUPABASE_SERVICE_ROLE_KEY')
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
      console.error('[PUT /api/orders/[orderId]/status] ERROR: 用户认证失败', userError?.message)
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

    // 6. 解析请求体
    let body: UpdateStatusRequest
    try {
      body = await request.json()
    } catch (parseError) {
      console.error('[PUT /api/orders/[orderId]/status] ERROR: 解析请求体失败', parseError)
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '请求体格式错误，请提供 JSON 格式的 { nextStatus: string }',
          data: null,
        },
        { status: 400 }
      )
    }

    // 7. 验证请求体
    if (!body.nextStatus || typeof body.nextStatus !== 'string') {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '请求体必须包含 nextStatus 字段（字符串）',
          data: null,
        },
        { status: 400 }
      )
    }

    // 8. 验证 nextStatus 是否为有效的订单状态
    if (!ALL_ORDER_STATUSES.includes(body.nextStatus as OrderStatus)) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_STATUS',
          message: `无效的订单状态: ${body.nextStatus}`,
          data: null,
        },
        { status: 400 }
      )
    }

    const nextStatus = body.nextStatus as OrderStatus

    // 9. 创建使用 Service Role Key 的客户端（用于数据库操作）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 10. 查询订单和用户权限
    // 获取订单信息（包含 user_id 和 status）
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, status')
      .eq('id', orderId)
      .single()

    // 11. 处理订单查询结果
    if (orderError || !orderData) {
      console.log('[PUT /api/orders/[orderId]/status] 订单未找到', {
        orderId,
        error: orderError?.message
      })
      return NextResponse.json(
        {
          success: false,
          code: 'ORDER_NOT_FOUND',
          message: '订单不存在',
          data: null,
        },
        { status: 404 }
      )
    }

    const currentStatus = orderData.status as OrderStatus
    const orderUserId = orderData.user_id

    // 12. 检查用户权限（订单所有者或 admin）
    // 查询用户是否是 admin
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single()

    const isAdmin = profileData?.is_admin === true

    // 权限检查：必须是订单所有者或 admin
    if (orderUserId !== userId && !isAdmin) {
      console.log('[PUT /api/orders/[orderId]/status] 权限不足', {
        orderId,
        orderUserId,
        userId,
        isAdmin
      })
      return NextResponse.json(
        {
          success: false,
          code: 'FORBIDDEN',
          message: '无权限访问此订单',
          data: null,
        },
        { status: 403 }
      )
    }

    // 13. 验证状态流转规则
    const validation = validateStatusTransition(currentStatus, nextStatus, isAdmin)

    if (!validation.allowed) {
      console.log('[PUT /api/orders/[orderId]/status] 状态流转验证失败', {
        orderId,
        currentStatus,
        nextStatus,
        reason: validation.reason
      })
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_STATUS_TRANSITION',
          message: validation.reason || '订单状态不允许此变更',
          data: null,
        },
        { status: 400 }
      )
    }

    // 14. 使用 RPC 函数原子性地更新订单状态和回滚库存（如果需要）
    // 该函数在单个事务中完成：状态更新 + 库存回滚（如果需要）
    const { data: updateResult, error: updateError } = await supabase.rpc(
      'update_order_status_with_rollback',
      {
        p_order_id: orderId,
        p_next_status: nextStatus,
      }
    )

    if (updateError || !updateResult || !updateResult.success) {
      console.error('[PUT /api/orders/[orderId]/status] ERROR: 更新订单状态失败', updateError || updateResult)
      const errorCode = updateResult?.code || 'UPDATE_FAILED'
      const errorMessage = updateResult?.message || '更新订单状态失败，请稍后重试'
      
      // 如果是状态流转错误，返回 400
      if (errorCode === 'INVALID_STATUS_TRANSITION') {
        return NextResponse.json(
          {
            success: false,
            code: 'INVALID_STATUS_TRANSITION',
            message: errorMessage,
            data: null,
          },
          { status: 400 }
        )
      }

      // 其他错误返回 500
      return NextResponse.json(
        {
          success: false,
          code: errorCode,
          message: errorMessage,
          data: null,
        },
        { status: 500 }
      )
    }

    // 16. 返回成功响应
    console.log('[PUT /api/orders/[orderId]/status] 订单状态更新成功', {
      orderId,
      fromStatus: currentStatus,
      toStatus: nextStatus,
      userId,
      isAdmin
    })

    return NextResponse.json(
      {
        success: true,
        data: {
          orderId: orderId,
          status: nextStatus,
        },
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    // 捕获所有未预期的错误，确保 API 一定返回响应
    console.error('[PUT /api/orders/[orderId]/status] ERROR: 未预期的错误', error)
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
