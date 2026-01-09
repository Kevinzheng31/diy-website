// API 路由：获取首页轮播横幅
// GET /api/home/banners
// 【绝对稳定版】永远返回成功结构，即使失败也返回空数组，不允许导致前端崩溃
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { Banner } from '@/types/homeContent'

// 禁用缓存，确保每次请求都从数据库实时读取数据
export const revalidate = 0
export const dynamic = 'force-dynamic'

// 请求超时时间（毫秒）
const REQUEST_TIMEOUT = 5000 // 5秒

export async function GET(request: NextRequest) {
  // 使用 try/catch 包裹所有逻辑，确保任何错误都不会导致 API 崩溃
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

    // 环境变量缺失：返回空数组，不返回错误（避免前端崩溃）
    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn('[banners API] 服务器配置错误：缺少 Supabase 环境变量')
      return NextResponse.json({
        data: [],
        error: null
      }, { status: 200 }) // 返回 200，而不是 500，确保前端不会崩溃
    }

    // 创建 Supabase 客户端（使用 anon key，通过 RLS 策略控制访问）
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 使用 Promise.race 实现超时控制
    const queryPromise = supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error('请求超时'))
      }, REQUEST_TIMEOUT)
    })

    // 执行查询（带超时保护）
    let queryResult
    try {
      queryResult = await Promise.race([queryPromise, timeoutPromise])
    } catch (timeoutError) {
      console.warn('[banners API] 查询超时，返回空数组')
      return NextResponse.json({
        data: [],
        error: null
      }, { status: 200 })
    }

    const { data, error } = queryResult

    // 查询错误：返回空数组，不返回错误（避免前端崩溃）
    if (error) {
      console.warn('[banners API] 查询轮播失败:', error.message)
      return NextResponse.json({
        data: [],
        error: null
      }, { status: 200 })
    }

    // 手动过滤：确保只返回在时间范围内的轮播
    const now = new Date()
    let activeBanners: Banner[] = []
    
    try {
      activeBanners = (data || []).filter((banner: Banner) => {
        try {
          if (banner.start_time && new Date(banner.start_time) > now) return false
          if (banner.end_time && new Date(banner.end_time) < now) return false
          return true
        } catch (dateError) {
          // 日期解析失败，跳过该条记录
          console.warn('[banners API] 日期解析失败，跳过记录:', banner.id)
          return false
        }
      })
    } catch (filterError) {
      console.warn('[banners API] 过滤轮播失败:', filterError)
      // 过滤失败，返回空数组
      activeBanners = []
    }

    // 添加调试日志
    console.log(`[banners API] 查询到 ${data?.length || 0} 条启用记录，过滤后 ${activeBanners.length} 条有效记录`)

    // 永远返回成功结构，即使数据为空
    return NextResponse.json({
      data: activeBanners || [], // 确保是数组，不能是 null/undefined
      error: null
    }, { status: 200 })
  } catch (error: unknown) {
    // 捕获所有未预期的错误，返回空数组
    console.error('[banners API] 未预期的错误:', error)
    const err = error as { message?: string }
    console.error('[banners API] 错误详情:', err.message || '未知错误')
    
    // 永远返回成功结构和空数组，不允许返回错误状态
    return NextResponse.json({
      data: [],
      error: null
    }, { status: 200 }) // 返回 200，而不是 500
  }
}

