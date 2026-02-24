// API 路由：获取今日特价（唯一数据源，首页与列表页共用）
// GET /api/home/daily-deals
// Query: limit?, offset?
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getTodayDeals } from '@/lib/getTodayDeals'

export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    const { searchParams } = new URL(request.url)
    const limitParam = searchParams.get('limit')
    const offsetParam = searchParams.get('offset')
    const limit = limitParam ? Math.max(0, parseInt(limitParam, 10)) : undefined
    const offset = offsetParam ? Math.max(0, parseInt(offsetParam, 10)) : undefined

    const data = await getTodayDeals(supabase, {
      limit: limit && Number.isFinite(limit) ? limit : undefined,
      offset: offset && Number.isFinite(offset) ? offset : undefined,
      now: new Date().toISOString(),
    })

    return NextResponse.json({ data, error: null })
  } catch (error: unknown) {
    console.error('[DailyDeals] error:', error)
    return NextResponse.json({ data: [], error: null })
  }
}
