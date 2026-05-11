import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ data: [], error: null }, { status: 200 })
    }

    const { language, settings } = await resolveLanguageWithSettings(request)

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data, error } = await supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    if (error) {
      return NextResponse.json({ data: [], error: null }, { status: 200 })
    }

    const now = new Date()
    const activeBanners = (data || [])
      .filter((banner: any) => {
        if (banner.start_time && new Date(banner.start_time) > now) return false
        if (banner.end_time && new Date(banner.end_time) < now) return false
        return true
      })
      .map((banner: any) => localizeRecord(banner, ['title', 'subtitle'], language, settings.fallback_language))

    return NextResponse.json({ data: activeBanners, error: null }, { status: 200 })
  } catch {
    return NextResponse.json({ data: [], error: null }, { status: 200 })
  }
}


