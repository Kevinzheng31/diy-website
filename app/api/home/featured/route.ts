import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

async function getFeaturedDeals(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    return { response: NextResponse.json({ data: null, error: '服务端配置错误' }, { status: 500 }) }
  }

  const { language, settings } = await resolveLanguageWithSettings(request)

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })

  const { data, error } = await supabase
    .from('featured_deals')
    .select(
      `
      *,
      product:products!product_id (
        id,
        name,
        name_zh,
        name_en,
        subtitle,
        subtitle_zh,
        subtitle_en,
        image_url,
        price_current,
        price_original,
        is_active,
        stock
      )
    `
    )
    .order('order_index', { ascending: true })

  if (error) {
    return { response: NextResponse.json({ data: null, error: error.message }, { status: 500 }) }
  }

  const now = new Date()
  const activeDeals = (data || [])
    .filter((deal: any) => {
      if (!deal.is_active) return false
      if (deal.start_time && new Date(deal.start_time) > now) return false
      if (deal.end_time && new Date(deal.end_time) < now) return false
      if (!deal.product || deal.product.is_active !== true) return false
      return true
    })
    .map((deal: any) => ({
      ...deal,
      product: localizeRecord(deal.product, ['name', 'subtitle'], language, settings.fallback_language),
    }))

  return { response: NextResponse.json({ data: activeDeals, error: null }) }
}

export async function GET(request: NextRequest) {
  const { response } = await getFeaturedDeals(request)
  return response
}

