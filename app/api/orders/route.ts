// API 路由：创建订单
// POST /api/orders
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// 从环境变量读取 Supabase 配置
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl) {
  throw new Error('Missing env.NEXT_PUBLIC_SUPABASE_URL')
}

if (!supabaseAnonKey) {
  throw new Error('Missing env.NEXT_PUBLIC_SUPABASE_ANON_KEY')
}

// 请求体类型定义
interface CreateOrderRequest {
  items: Array<{
    product_id: string
    quantity: number
    price_each: number
  }>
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
 * - 通过 setSession 恢复用户会话
 */
export async function POST(request: NextRequest) {
  try {
    // 1. 从请求头获取 Bearer Token
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json(
        { success: false, message: '缺少认证 token' },
        { status: 401 }
      )
    }

    // 2. 创建 Supabase 客户端并设置 session
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 3. 使用 token 恢复用户会话
    const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
      access_token: token,
      refresh_token: '', // 仅使用 access_token，refresh_token 可以为空
    })

    if (sessionError || !sessionData.session) {
      return NextResponse.json(
        { success: false, message: '无效 token' },
        { status: 401 }
      )
    }

    // 4. 获取用户信息
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json(
        { success: false, message: '无法获取用户信息' },
        { status: 401 }
      )
    }

    const userId = user.id

    // 2. 解析请求体
    let body: CreateOrderRequest
    try {
      body = await request.json()
    } catch (parseError) {
      return NextResponse.json(
        {
          success: false,
          message: '请求体格式错误',
        },
        { status: 400 }
      )
    }

    // 3. 验证请求数据
    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: '购物车为空，无法创建订单',
        },
        { status: 400 }
      )
    }

    // 验证每个商品项
    for (const item of body.items) {
      if (!item.product_id || typeof item.quantity !== 'number' || item.quantity <= 0) {
        return NextResponse.json(
          {
            success: false,
            message: '商品数据格式错误',
          },
          { status: 400 }
        )
      }
      if (typeof item.price_each !== 'number' || item.price_each < 0) {
        return NextResponse.json(
          {
            success: false,
            message: '商品价格格式错误',
          },
          { status: 400 }
        )
      }
    }

    // 4. 先创建订单记录（status="pending"）
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: userId,
        status: 'pending',
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (orderError || !orderData) {
      console.error('创建订单失败:', orderError)
      return NextResponse.json(
        {
          success: false,
          message: orderError?.message || '创建订单失败',
        },
        { status: 500 }
      )
    }

    const orderId = orderData.id

    // 5. 批量插入订单商品记录
    const orderItems = body.items.map((item) => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      price_each: item.price_each,
      subtotal: item.price_each * item.quantity,
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) {
      console.error('创建订单商品失败:', itemsError)
      
      // 如果插入订单商品失败，尝试删除已创建的订单（回滚）
      await supabase.from('orders').delete().eq('id', orderId)
      
      return NextResponse.json(
        {
          success: false,
          message: itemsError.message || '创建订单商品失败',
        },
        { status: 500 }
      )
    }

    // 6. 计算总价并更新 orders.total_amount
    const totalAmount = body.items.reduce((sum, item) => {
      return sum + item.price_each * item.quantity
    }, 0)

    const { error: updateError } = await supabase
      .from('orders')
      .update({ total_amount: totalAmount })
      .eq('id', orderId)

    if (updateError) {
      console.error('更新订单总价失败:', updateError)
      // 即使更新失败，订单和商品已经创建，返回成功但记录错误
      // 或者可以选择回滚整个订单
      return NextResponse.json(
        {
          success: false,
          message: updateError.message || '更新订单总价失败',
        },
        { status: 500 }
      )
    }

    // 7. 返回成功响应
    return NextResponse.json(
      {
        success: true,
        order_id: orderId,
        status: 'pending',
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    // 捕获其他未预期的错误
    console.error('创建订单异常:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      {
        success: false,
        message: err.message || '服务器错误，请稍后再试',
      },
      { status: 500 }
    )
  }
}

