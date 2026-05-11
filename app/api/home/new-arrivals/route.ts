import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ data: null, error: '服务端配置错误' }, { status: 500 })
    }

    const { language, settings } = await resolveLanguageWithSettings(request)

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    const { data, error } = await supabase
      .from('new_arrivals')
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
          price_original
        )
      `
      )
      .order('order_index', { ascending: true })

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    const localized = (data || []).map((item: any) => ({
      ...item,
      product: item.product ? localizeRecord(item.product, ['name', 'subtitle'], language, settings.fallback_language) : null,
    }))

    return NextResponse.json({ data: localized, error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || '服务端错误' }, { status: 500 })
  }
}


