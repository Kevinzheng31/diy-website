// API 路由：从 Supabase 读取 categories 表数据
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'

/**
 * GET /api/categories
 * 从 Supabase 的 categories 表中读取所有分类数据
 * 按名称排序
 * 返回格式：{ data, error }
 */
export async function GET() {
  try {
    // 从 Supabase 查询 categories 表，按名称排序
    const { data, error } = await supabaseServer
      .from('categories')
      .select('*')
      .order('name', { ascending: true })

    // 如果查询出错，返回错误信息
    if (error) {
      console.error('Supabase 查询错误:', error)
      return NextResponse.json(
        { 
          data: null,
          error: {
            message: error.message,
            hint: error.hint || '请检查 Supabase categories 表是否存在，以及 RLS 策略是否正确配置'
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
  } catch (error: unknown) {
    // 捕获其他错误
    console.error('API 路由错误:', error)
    const err = error as { message?: string; hint?: string }
    return NextResponse.json(
      { 
        data: null,
        error: {
          message: err.message ?? '服务器错误，请稍后再试',
          hint: err.hint || '请检查 Supabase 表是否存在，以及 RLS 是否配置正确'
        }
      },
      { status: 500 }
    )
  }
}

