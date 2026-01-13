// API 路由：创建订单
// POST /api/orders
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// 请求体类型定义（统一SKU抽象）
interface CreateOrderRequest {
  items: Array<{
    product_id: string  // sku_id（对于super_deal也使用sku_id作为product_id）
    quantity: number
    price_each: number
    display_snapshot: {  // 展示快照（必须提供）
      name: string
      image_url?: string
      specs?: any
      source_label?: string
    }
  }>
  shipping_name: string
  shipping_phone: string
  shipping_address: string
}

/**
 * POST /api/orders
 * 创建订单接口
 * 
 * 功能：
 * - 从前端接收购物车数据
 * - 创建一条订单（orders）
 * - 创建多条订单商品记录（order_items）
 * - 自动计算总价
 * - 绑定当前登录用户
 * - 返回创建完成的订单数据
 * 
 * 认证方式：
 * - 使用 Bearer Token 从请求头 Authorization 中获取
 * - 使用 getUser(token) 直接验证 token（Supabase 官方推荐方式）
 * 
 * 数据库操作：
 * - 使用 Service Role Key 创建客户端执行数据库操作
 * - 虽然绕过 RLS，但我们手动验证了用户身份，确保 user_id 来自验证后的用户
 * - 这保证了安全性：user_id 不是用户输入的，而是来自验证后的用户对象
 */
export async function POST(request: NextRequest) {
  try {
    // 检查必需的环境变量（在请求处理函数内检查，避免模块加载时崩溃）
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('[ERROR] Missing Supabase URL or Anon Key environment variables')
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
      console.error('[ERROR] Missing SUPABASE_SERVICE_ROLE_KEY environment variable')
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

    // 调试日志：检查请求头
    const authHeader = request.headers.get('authorization')
    console.log('[DEBUG] /api/orders request headers:', {
      authHeaderPreview: authHeader?.substring(0, 30) + '...',
      hasAuthHeader: !!authHeader,
      authHeaderLength: authHeader?.length || 0
    })

    // 1. 从请求头获取 Bearer Token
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

    // 2. 创建 Supabase 客户端（用于验证用户身份）
    // 使用 anon key 创建客户端，用于验证 token
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 3. 使用 token 直接获取用户信息（Supabase 官方推荐方式）
    // 说明：getUser(token) 会直接验证 token 并返回用户信息，不需要先设置 session
    const {
      data: { user },
      error: userError
    } = await supabaseAuth.auth.getUser(token)

    // 调试日志：检查 getUser 的结果
    console.log('[DEBUG] getUser result:', {
      userId: user?.id || null,
      userEmail: user?.email || null,
      userError: userError?.message || null,
      userErrorCode: userError?.status || null,
      hasUser: !!user
    })

    if (userError || !user) {
      console.error('[ERROR] User authentication failed:', userError?.message || 'No user returned')
      return NextResponse.json(
        { 
          success: false, 
          code: 'UNAUTHORIZED',
          message: 'Unauthorized',
          data: null,
        },
        { status: 401 }
      )
    }

    // 4. 创建使用 Service Role Key 的客户端（用于数据库操作）
    // 说明：Service Role Key 会绕过 RLS，但我们已经在上面手动验证了用户身份
    // 这确保了 user_id 来自验证后的用户（user.id），不是用户输入的，保证了安全性
    // 选择 Service Role Key 的原因：
    // - 在服务端 API 路由中，RLS 策略的 auth.uid() 无法正确识别用户（因为没有浏览器会话）
    // - 使用 Service Role Key 可以绕过 RLS，但我们必须手动验证用户身份
    // - user_id 来自验证后的 user.id，确保了安全性（用户无法伪造 user_id）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    const userId = user.id

    // 5. 解析请求体
    let body: CreateOrderRequest
    try {
      body = await request.json()
    } catch (parseError) {
      console.error('[ERROR] Failed to parse request body:', parseError)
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

    // 6. 验证请求数据
    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '购物车为空，无法创建订单',
          data: null,
        },
        { status: 400 }
      )
    }

    // 交易级校验：仅校验基础字段格式，不依赖表查询
    // 所有校验失败统一收集错误，最后一次性返回
    const itemValidationErrors: string[] = []
    for (let i = 0; i < body.items.length; i++) {
      const item = body.items[i]
      
      // 验证 product_id (sku_id) - 必须非空（可以是字符串、数字或UUID）
      if (item.product_id === null || item.product_id === undefined || item.product_id === '') {
        itemValidationErrors.push(`第${i + 1}项商品ID无效`)
        continue
      }
      // 验证 quantity（必须 >= 1 的整数）
      if (typeof item.quantity !== 'number' || !Number.isInteger(item.quantity) || item.quantity < 1) {
        itemValidationErrors.push(`第${i + 1}项商品数量无效`)
        continue
      }
      // 验证 price_each（必须 > 0 的有效数字）
      if (typeof item.price_each !== 'number' || !Number.isFinite(item.price_each) || item.price_each <= 0) {
        itemValidationErrors.push(`第${i + 1}项商品价格无效`)
        continue
      }
      // 验证 display_snapshot（必须存在且有name）
      if (!item.display_snapshot || typeof item.display_snapshot !== 'object' || !item.display_snapshot.name || typeof item.display_snapshot.name !== 'string' || item.display_snapshot.name.trim() === '') {
        itemValidationErrors.push(`第${i + 1}项商品名称无效`)
        continue
      }
    }

    // 如果有验证错误，统一返回（不暴露详细错误信息）
    if (itemValidationErrors.length > 0) {
      console.error('[POST /api/orders] 订单项验证失败:', itemValidationErrors.length, 'errors, Items sample:', body.items[0] ? {
        product_id: body.items[0].product_id,
        quantity: body.items[0].quantity,
        price_each: body.items[0].price_each,
        has_display_snapshot: !!body.items[0].display_snapshot,
        display_name: body.items[0].display_snapshot?.name
      } : null)
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_ITEM_DATA',
          message: '订单商品数据不完整，请返回购物车重新加入',
          data: null,
        },
        { status: 400 }
      )
    }

    // 验证收货信息
    if (!body.shipping_name || typeof body.shipping_name !== 'string' || body.shipping_name.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '收货人姓名不能为空',
          data: null,
        },
        { status: 400 }
      )
    }

    if (!body.shipping_phone || typeof body.shipping_phone !== 'string' || body.shipping_phone.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '联系电话不能为空',
          data: null,
        },
        { status: 400 }
      )
    }

    if (!body.shipping_address || typeof body.shipping_address !== 'string' || body.shipping_address.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message: '收货地址不能为空',
          data: null,
        },
        { status: 400 }
      )
    }

    // 7. 准备 RPC 参数并调用（统一SKU抽象）
    // 确保 product_id 转换为字符串（兼容 UUID 和数字 ID）
    const itemsJson = body.items.map((item) => ({
      product_id: String(item.product_id), // 统一转换为字符串（UUID 或数字 ID）
      quantity: item.quantity,
      price_each: item.price_each,
      display_snapshot: item.display_snapshot  // 传递display快照
    }))

    // 添加调试日志：确认数据格式正确，准备调用 RPC
    console.log('[POST /api/orders] 准备调用 RPC, items count:', itemsJson.length, 'First item:', itemsJson[0] ? {
      product_id: itemsJson[0].product_id,
      quantity: itemsJson[0].quantity,
      price_each: itemsJson[0].price_each,
      has_display_snapshot: !!itemsJson[0].display_snapshot,
      display_name: itemsJson[0].display_snapshot?.name
    } : 'N/A')

    const { data: rpcResult, error: rpcError } = await supabase.rpc(
      'create_order_with_stock_check',
      {
        p_user_id: userId,  // 来自验证后的用户，确保安全性
        p_items: itemsJson,
        p_shipping_name: body.shipping_name.trim(),
        p_shipping_phone: body.shipping_phone.trim(),
        p_shipping_address: body.shipping_address.trim(),
      }
    )

    // 添加日志：确认请求已进入 RPC
    console.log('[POST /api/orders] RPC 调用完成, rpcError:', rpcError?.message || null, 'rpcResult:', rpcResult ? { success: rpcResult.success, code: rpcResult.code } : null)

    if (rpcError) {
      console.error('[ERROR] RPC call failed:', rpcError)
      return NextResponse.json(
        {
          success: false,
          code: 'ORDER_CREATION_FAILED',
          message: '创建订单失败，请稍后重试',
          data: null,
        },
        { status: 500 }
      )
    }

    // RPC 函数返回 JSONB，已经包含 success 和 data/code/message
    // 直接透传 RPC 返回的错误给前端（JSON 格式）
    // RPC 函数已不返回 PRODUCT_NOT_FOUND，所有错误直接透传
    if (!rpcResult || !rpcResult.success) {
      const errorCode = rpcResult?.code || 'ORDER_CREATION_FAILED'
      const errorMessage = rpcResult?.message || '创建订单失败'
      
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

    // 成功响应
    const orderId = rpcResult.data?.orderId
    return NextResponse.json(
      {
        success: true,
        data: {
          orderId: orderId,
          status: rpcResult.data?.status || 'pending',
        },
        // 保留向后兼容的字段
        orderId: orderId,
        order_id: orderId,
        status: rpcResult.data?.status || 'pending',
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    // 捕获其他未预期的错误
    console.error('[ERROR] Unexpected error in create order:', error)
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

/**
 * GET /api/orders
 * 获取当前用户的订单列表
 * 
 * 功能：
 * - 验证用户身份
 * - 查询当前用户的所有订单
 * - 按创建时间倒序排列
 * - 返回订单基本信息
 * 
 * 认证方式：
 * - 使用 Bearer Token 从请求头 Authorization 中获取
 * - 使用 getUser(token) 直接验证 token（Supabase 官方推荐方式）
 */
export async function GET(request: NextRequest) {
  // 【修复点 5】添加调试日志，确保 API 被调用
  console.log('[GET /api/orders] 开始处理请求')

  try {
    // 检查必需的环境变量
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('[GET /api/orders] ERROR: 缺少 Supabase URL 或 Anon Key')
      return NextResponse.json(
        { success: false, message: 'Server misconfigured: missing Supabase credentials' },
        { status: 500 }
      )
    }

    if (!supabaseServiceRoleKey) {
      console.error('[GET /api/orders] ERROR: 缺少 SUPABASE_SERVICE_ROLE_KEY')
      return NextResponse.json(
        { success: false, message: 'Server misconfigured: missing service role key' },
        { status: 500 }
      )
    }

    // 1. 从请求头获取 Bearer Token
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
      console.warn('[GET /api/orders] WARN: 请求头中缺少认证 token')
      return NextResponse.json(
        { success: false, message: '缺少认证 token' },
        { status: 401 }
      )
    }

    console.log('[GET /api/orders] Token 已获取，长度:', token.length)

    // 2. 创建 Supabase 客户端（用于验证用户身份）
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 3. 使用 token 直接获取用户信息
    console.log('[GET /api/orders] 开始验证用户身份')
    const {
      data: { user },
      error: userError
    } = await supabaseAuth.auth.getUser(token)

    // 区分不同类型的认证错误
    // 原因：不是所有的认证错误都需要用户重新登录，有些可能是 token 暂时过期但可以刷新
    if (userError || !user) {
      console.error('[GET /api/orders] ERROR: 用户认证失败', {
        errorMessage: userError?.message,
        errorStatus: userError?.status,
        hasUser: !!user
      })

      // 区分错误类型：
      // - token 格式错误、无效 → 真正的 401，需要重新登录
      // - token 过期但 refresh token 有效 → Supabase 客户端应该自动刷新（这种情况理论上不会发生，因为前端已经获取了最新 token）
      // 这里统一返回 401，由前端判断是否真的需要退出登录
      return NextResponse.json(
        { 
          success: false, 
          message: '认证失败，请重新登录',
          code: 'UNAUTHORIZED'
        },
        { status: 401 }
      )
    }

    console.log('[GET /api/orders] 用户认证成功，userId:', user.id)

    // 4. 创建使用 Service Role Key 的客户端（用于数据库操作）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    const userId = user.id

    // 5. 查询当前用户的所有订单，按创建时间倒序
    console.log('[GET /api/orders] 开始查询订单，userId:', userId)
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, total_amount, created_at, shipping_name, shipping_phone, shipping_address')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (ordersError) {
      console.error('[GET /api/orders] ERROR: 查询订单失败', ordersError)
      return NextResponse.json(
        {
          success: false,
          message: '获取订单列表失败，请稍后重试',
        },
        { status: 500 }
      )
    }

    console.log('[GET /api/orders] 查询成功，订单数量:', orders?.length || 0)

    // 6. 返回订单列表
    // 【修复点 6】确保 API 一定返回 JSON，不会挂起
    const response = NextResponse.json(
      {
        success: true,
        orders: orders || [],
      },
      { status: 200 }
    )

    console.log('[GET /api/orders] 返回响应')
    return response
  } catch (error: unknown) {
    // 【修复点 7】捕获所有异常，确保 API 一定返回响应
    // 原因：任何未捕获的异常都会导致 API 挂起，前端会一直等待
    console.error('[GET /api/orders] ERROR: 未预期的错误', error)
    const err = error as { message?: string }
    const response = NextResponse.json(
      {
        success: false,
        message: '服务器错误，请稍后再试',
      },
      { status: 500 }
    )
    console.log('[GET /api/orders] 返回错误响应')
    return response
  }
}
