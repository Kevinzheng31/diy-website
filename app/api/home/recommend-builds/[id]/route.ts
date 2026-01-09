// API 路由：获取单个装机推荐详情（首页展示）
// GET /api/home/recommend-builds/[id]
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    const { id } = params

    // 查询单个装机推荐，只返回启用的
    // 使用 .select('*') 确保所有字段（包括 JSONB）正确返回
    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('*')
      .eq('id', id)
      .eq('is_active', true)
      .single()

    if (error) {
      console.error('[RecommendBuildDetail] query error:', error)
      return NextResponse.json(
        { data: null, error: null }
      )
    }

    if (!data) {
      return NextResponse.json(
        { data: null, error: null }
      )
    }

    // 关键日志：检查数据库返回的原始 spec 值（在 any 处理之前）
    console.log('[FIX SPEC] DB raw spec:', data.spec)
    console.log('[FIX SPEC] DB raw spec type:', typeof data.spec)
    console.log('[FIX SPEC] DB raw spec is null:', data.spec === null)
    console.log('[FIX SPEC] DB raw spec is undefined:', data.spec === undefined)
    console.log('[FIX SPEC] DB raw spec constructor:', data.spec?.constructor?.name)
    console.log('[FIX SPEC] DB raw spec keys:', data.spec && typeof data.spec === 'object' && !Array.isArray(data.spec) ? Object.keys(data.spec) : 'N/A')
    console.log('[FIX SPEC] DB raw spec stringified:', data.spec ? JSON.stringify(data.spec) : 'null')

    // 处理 spec 字段：确保返回真正的 JSON 对象
    let spec = data.spec

    // 如果 spec 是 null 或 undefined，设置为空对象
    if (spec === null || spec === undefined) {
      console.warn('[FIX SPEC] spec is null/undefined, setting to {}')
      spec = {}
    } 
    // 如果 spec 是字符串，解析为 JSON
    else if (typeof spec === 'string') {
      try {
        spec = JSON.parse(spec)
        console.log('[FIX SPEC] Parsed string to object, keys:', Object.keys(spec))
      } catch (parseError) {
        console.error('[FIX SPEC] Failed to parse spec string:', parseError, 'String:', spec)
        spec = {}
      }
    } 
    // 如果 spec 已经是对象
    else if (typeof spec === 'object') {
      // 如果是数组，不应该发生，但处理一下
      if (Array.isArray(spec)) {
        console.warn('[FIX SPEC] spec is array (unexpected), converting to {}')
        spec = {}
      } else {
        // 已经是对象，检查是否是纯对象
        // 注意：不要使用 JSON.parse(JSON.stringify()) 过度处理，这可能导致数据丢失
        // Supabase 的 JSONB 字段应该直接返回纯对象
        if (spec.constructor !== Object && spec.constructor !== null) {
          // 如果不是纯对象（可能是特殊类型），转换为纯对象
          try {
            spec = JSON.parse(JSON.stringify(spec))
            console.log('[FIX SPEC] Converted to plain object, keys:', Object.keys(spec))
          } catch (e) {
            console.error('[FIX SPEC] Failed to convert to plain object:', e)
            spec = {}
          }
        } else {
          // 已经是纯对象，直接使用（不要过度处理）
          console.log('[FIX SPEC] spec is already plain object, keys:', Object.keys(spec))
        }
      }
    } 
    // 其他类型（不应该发生）
    else {
      console.warn('[FIX SPEC] spec is unexpected type:', typeof spec, 'value:', spec)
      spec = {}
    }

    // 关键日志：检查最终返回给前端的 spec 值
    console.log('[FIX SPEC] Final spec to client:', spec)
    console.log('[FIX SPEC] Final spec keys:', Object.keys(spec))
    console.log('[FIX SPEC] Final spec keys length:', Object.keys(spec).length)

    // 构建处理后的数据
    const processedData = {
      ...data,
      spec: spec
    }

    return NextResponse.json({
      data: processedData,
      error: null
    })
  } catch (error: unknown) {
    console.error('[RecommendBuildDetail] fatal error:', error)
    return NextResponse.json(
      { data: null, error: null }
    )
  }
}

