// API 路由：获取订单详情
// GET /api/orders/[orderId]
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * GET /api/orders/[orderId]
 * 获取订单详情接口
 * 
 * 功能：
 * - 从 URL 参数中获取 orderId
 * - 验证用户身份（Bearer Token）
 * - 查询订单详情（确保只能查询自己的订单）
 * - 查询订单商品列表
 * - 返回完整的订单信息
 * 
 * 安全要求：
 * - 必须提供有效的 Bearer Token
 * - 只能查询当前登录用户自己的订单
 * - 如果订单不存在或不属于当前用户，返回 404
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    // 1. 检查必需的环境变量
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('[GET /api/orders/[orderId]] ERROR: 缺少 Supabase URL 或 Anon Key')
      return NextResponse.json(
        { success: false, message: 'Server misconfigured: missing Supabase credentials' },
        { status: 500 }
      )
    }

    if (!supabaseServiceRoleKey) {
      console.error('[GET /api/orders/[orderId]] ERROR: 缺少 SUPABASE_SERVICE_ROLE_KEY')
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
      console.error('[GET /api/orders/[orderId]] ERROR: 用户认证失败', userError?.message)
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

    // 6. 创建使用 Service Role Key 的客户端（用于数据库操作）
    // 说明：虽然使用 Service Role Key 可以绕过 RLS，但我们手动验证了用户身份
    // 并在查询时添加 user_id 过滤条件，确保安全
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 7. 查询订单（确保只能查询当前用户的订单）
    // 关键安全点：同时检查 orderId 和 user_id，防止越权访问
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, status, total_amount, created_at, shipping_name, shipping_phone, shipping_address')
      .eq('id', orderId)
      .eq('user_id', userId)  // 🔒 安全：确保只能查询自己的订单
      .single()

    // 8. 处理订单查询结果
    if (orderError || !orderData) {
      // 订单不存在或不属于当前用户，返回 404
      // 注意：不区分"订单不存在"和"无权访问"，统一返回 404，避免泄露信息
      console.log('[GET /api/orders/[orderId]] 订单未找到或无权限', {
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

    // 9. 查询订单商品列表（包含display_snapshot，统一SKU抽象）
    // 不再查询products表，完全依赖display_snapshot
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('id, product_id, quantity, price_each, subtotal, display_snapshot')
      .eq('order_id', orderId)
      .order('id', { ascending: true })

    if (itemsError || !orderItems) {
      console.error('[GET /api/orders/[orderId]] ERROR: 查询订单商品失败', itemsError)
      return NextResponse.json(
        {
          success: false,
          message: '获取订单商品信息失败，请稍后重试'
        },
        { status: 500 }
      )
    }

    // 10. 如果订单项为空，直接返回空数组
    if (orderItems.length === 0) {
      return NextResponse.json(
        {
          success: true,
          order: {
            id: orderData.id,
            user_id: orderData.user_id,
            status: orderData.status,
            total_amount: orderData.total_amount,
            created_at: orderData.created_at,
            shipping_name: orderData.shipping_name,
            shipping_phone: orderData.shipping_phone,
            shipping_address: orderData.shipping_address,
            items: []
          }
        },
        { status: 200 }
      )
    }

    // 11. 组合订单项信息，优先使用display_snapshot（统一SKU抽象）
    // 不再查询products表，所有展示信息都来自display_snapshot
    const transformedItems = orderItems.map((item: any) => {
      // 优先使用display_snapshot（如果存在且有效）
      const displaySnapshot = item.display_snapshot
      
      // 如果display_snapshot存在且有效，使用它
      // 否则显示提示信息（历史快照缺失）
      const display = displaySnapshot && displaySnapshot.name
        ? {
            name: displaySnapshot.name,
            image_url: displaySnapshot.image_url || null,
            specs: displaySnapshot.specs || null,
            source_label: displaySnapshot.source_label || null
          }
        : {
            name: '商品信息不可用（历史快照缺失）',
            image_url: null,
            specs: null,
            source_label: null
          }
      
      return {
        id: item.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price_each: item.price_each,
        subtotal: item.subtotal,
        display_snapshot: display,  // 优先返回display_snapshot（统一SKU抽象）
        product: null  // 不再查询products表，product字段设为null
      }
    })

    // 11. 组装并返回完整的订单数据
    // 注意：保持数据库字段命名（snake_case），前端负责转换为 camelCase
    return NextResponse.json(
      {
        success: true,
        order: {
          id: orderData.id,
          user_id: orderData.user_id,
          status: orderData.status,
          total_amount: orderData.total_amount,
          created_at: orderData.created_at,
          shipping_name: orderData.shipping_name,
          shipping_phone: orderData.shipping_phone,
          shipping_address: orderData.shipping_address,
          items: transformedItems
        }
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    // 捕获所有未预期的错误，确保 API 一定返回响应
    console.error('[GET /api/orders/[orderId]] ERROR: 未预期的错误', error)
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

