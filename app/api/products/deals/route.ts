// API 路由：查询特惠商品
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'

/**
 * GET /api/products/deals
 * 从 Supabase 查询特惠商品（is_deal = true）
 * 按创建时间倒序排列
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const condition = searchParams.get('condition') // 'used' | 'like_new' | 'new' | null
    
    let query = supabaseServer
      .from('products')
      .select('*')
      .eq('is_deal', true)
      .order('created_at', { ascending: false })
    
    // 如果指定了condition，添加过滤条件
    if (condition && ['used', 'like_new', 'new'].includes(condition)) {
      query = query.eq('condition', condition)
    }

    const { data, error } = await query

    // 处理字段缺失错误
    // 如果字段不存在，返回空数组而不是500错误，避免页面崩溃
    if (error) {
      // 检查是否是字段缺失错误（column does not exist）
      // Supabase/PostgreSQL 错误可能包含: code '42703' 或 message 包含 'does not exist'
      const errorMessage = error.message?.toLowerCase() || ''
      const errorCode = error.code || ''
      
      const isColumnMissingError = 
        errorCode === '42703' || // PostgreSQL undefined_column 错误代码
        errorMessage.includes('does not exist') ||
        errorMessage.includes('column') && (errorMessage.includes('is_deal') || errorMessage.includes('condition'))
      
      if (isColumnMissingError) {
        console.warn('⚠️ 数据库字段缺失警告: products表缺少is_deal或condition字段')
        console.warn('请执行 migrations/001_add_deal_fields.sql 来添加字段')
        console.warn('错误详情:', error.message)
        // 返回空数组，让页面显示优雅的空状态
        return NextResponse.json({
          data: [],
          error: null
        })
      }
      
      // 其他真正的数据库错误（连接失败、表不存在等）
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

