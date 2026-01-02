// API 路由：查询特惠商品
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'

/**
 * GET /api/products/deals
 * 从 Supabase 查询特惠商品（price_original > price_current）
 * 注意：is_deal 和 condition 字段在数据库中不存在，已删除
 * 现在只通过价格判断是否为特惠商品
 * 按创建时间倒序排列
 */
export async function GET(request: Request) {
  try {
    // condition 参数不再使用（condition 字段不存在）
    // const { searchParams } = new URL(request.url)
    // const condition = searchParams.get('condition') // 'used' | 'like_new' | 'new' | null
    
    // 先获取所有商品，然后在内存中过滤出特惠商品（price_original > price_current）
    // 注意：Supabase 不支持在 where 条件中直接比较两个字段，需要获取数据后过滤
    const { data: allProducts, error: queryError } = await supabaseServer
      .from('products')
      .select(`
        id,
        name,
        brand,
        category_id,
        description,
        price_original,
        price_current,
        stock,
        status,
        image_url,
        specs,
        created_at,
        categories!category_id (
          id,
          name,
          slug
        )
      `)
      .order('created_at', { ascending: false })

    if (queryError) {
      throw queryError
    }

    // 在内存中过滤：只返回 price_original > price_current 的商品
    const data = (allProducts || []).filter((product: any) => {
      return product.price_original != null && 
             product.price_current != null && 
             product.price_original > product.price_current
    })

    // 兼容旧的 condition 参数（虽然不再使用，但保留以防前端传递）
    // if (condition && ['used', 'like_new', 'new'].includes(condition)) {
    //   // condition 字段不存在，不再过滤
    // }

    const error = null // 过滤后没有错误

    // 处理查询错误
    if (error) {
      console.error('Supabase 查询错误:', error)
      return NextResponse.json(
        { 
          data: null,
          error: {
            message: error.message,
            hint: error.hint || '请检查 Supabase 表是否存在，以及 RLS 策略是否正确配置'
          }
        },
        { status: 500 }
      )
    }

    // 正常返回数据（即使为空数组也是正常情况，不是错误）
    // 空数组表示没有符合条件的特惠商品，应该显示空状态提示
    return NextResponse.json({
      data: data || [],
      error: null
    })
  } catch (error) {
    console.error('API 路由错误:', error)
    return NextResponse.json(
      { 
        data: null,
        error: {
          message: error instanceof Error ? error.message : '未知错误'
        }
      },
      { status: 500 }
    )
  }
}

