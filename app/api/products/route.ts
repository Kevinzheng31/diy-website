// API 路由：从 Supabase 读取 products 表数据
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'

/**
 * GET /api/products
 * 从 Supabase 的 products 表中读取所有产品数据
 * 按创建时间倒序排列（最新的在前）
 * 返回格式：{ data, error }
 */
export async function GET() {
  try {
    // 从 Supabase 查询 products 表，按创建时间倒序排列
    const { data, error } = await supabaseServer
      .from('products')
      .select('*')
      .order('created_at', { ascending: false }) // 按创建时间倒序

    // 如果查询出错，返回错误信息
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

    // 返回成功响应，统一格式：{ data, error }
    return NextResponse.json({
      data: data || [],
      error: null
    })
  } catch (error) {
    // 捕获其他错误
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

