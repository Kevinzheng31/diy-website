// API 路由：管理员获取订单详情
// GET /api/admin/orders/[orderId]
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * GET /api/admin/orders/[orderId]
 * 获取订单详情（管理员专用）
 * 
 * 功能：
 * - 验证用户身份（Bearer Token）
 * - 验证管理员权限（profiles.is_admin = true）
 * - 查询任意订单（不限制用户）
 * - 查询订单商品列表
 * - 返回完整的订单信息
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
      console.error('[GET /api/admin/orders/[orderId]] ERROR: 缺少 Supabase URL 或 Anon Key')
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
      console.error('[GET /api/admin/orders/[orderId]] ERROR: 缺少 SUPABASE_SERVICE_ROLE_KEY')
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
      console.error('[GET /api/admin/orders/[orderId]] ERROR: 用户认证失败', userError?.message)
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
      console.error('[GET /api/admin/orders/[orderId]] ERROR: 权限不足', profileError?.message)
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

    // 8. 查询订单（管理员可以查询任意订单）
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, status, total_amount, created_at, shipping_name, shipping_phone, shipping_address')
      .eq('id', orderId)
      .single()

    // 9. 处理订单查询结果
    if (orderError || !orderData) {
      console.log('[GET /api/admin/orders/[orderId]] 订单未找到', {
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

    // 10. 查询订单商品列表（包含display_snapshot）
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('id, product_id, quantity, price_each, subtotal, display_snapshot')
      .eq('order_id', orderId)
      .order('id', { ascending: true })

    if (itemsError || !orderItems) {
      console.error('[GET /api/admin/orders/[orderId]] ERROR: 查询订单商品失败', itemsError)
      return NextResponse.json(
        {
          success: false,
          code: 'QUERY_FAILED',
          message: '获取订单商品信息失败，请稍后重试',
          data: null,
        },
        { status: 500 }
      )
    }

    // 11. 如果订单项为空，直接返回空数组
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

    // 12. 查询关联的商品信息（仅作为补充，display_snapshot优先）
    const productIds = orderItems.map(item => item.product_id).filter(Boolean) as string[]
    const { data: productsData, error: productsError } = await supabase
      .from('products')
      .select('id, name, specs, image_url, category')
      .in('id', productIds)

    // 即使查询商品失败，仍然返回订单项基本信息（product 为 null）
    const productsMap = new Map<string, any>()
    if (!productsError && productsData) {
      productsData.forEach((p: any) => {
        productsMap.set(p.id, p)
      })
    } else if (productsError) {
      console.error('[GET /api/admin/orders/[orderId]] WARNING: 查询商品信息失败，将使用display_snapshot', productsError)
    }

    // 13. 组合订单项信息，优先返回display_snapshot（统一SKU抽象）
    const transformedItems = orderItems.map((item: any) => {
      // 优先使用display_snapshot（如果存在且有效）
      const displaySnapshot = item.display_snapshot
      const productData = productsMap.get(item.product_id)
      
      // 如果display_snapshot存在且有效，使用它；否则使用product数据（向后兼容）
      const display = displaySnapshot && displaySnapshot.name
        ? {
            name: displaySnapshot.name,
            image_url: displaySnapshot.image_url || productData?.image_url,
            specs: displaySnapshot.specs || productData?.specs,
            source_label: displaySnapshot.source_label
          }
        : productData
          ? {
              name: productData.name,
              image_url: productData.image_url,
              specs: productData.specs,
              source_label: undefined
            }
          : {
              name: `商品 ID: ${item.product_id}`,  // 最后的fallback
              image_url: undefined,
              specs: undefined,
              source_label: undefined
            }
      
      return {
        id: item.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price_each: item.price_each,
        subtotal: item.subtotal,
        display_snapshot: display,  // 优先返回display_snapshot（统一SKU抽象）
        product: productData ? {
          id: productData.id,
          name: productData.name,
          specs: productData.specs,
          image_url: productData.image_url,
          category: productData.category
        } : null  // 保留product字段用于向后兼容
      }
    })

    // 14. 组装并返回完整的订单数据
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
    console.error('[GET /api/admin/orders/[orderId]] ERROR: 未预期的错误', error)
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

