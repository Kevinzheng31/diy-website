import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    const { language, settings } = await resolveLanguageWithSettings(request)

    const { data, error } = await supabase
      .from('super_deals')
      .select(
        `
        id,
        deal_type,
        discount_percent,
        order_index,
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
          description,
          description_zh,
          description_en,
          stock,
          is_active
        )
      `
      )
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    if (error) {
      return NextResponse.json({ data: [], error: null })
    }

    const filteredData = (data || [])
      .filter((item: any) => item.product && item.product.id)
      .map((item: any) => ({
        ...item,
        product: localizeRecord(item.product, ['name', 'subtitle', 'description'], language, settings.fallback_language),
      }))

    return NextResponse.json({ data: filteredData, error: null })
  } catch {
    return NextResponse.json({ data: [], error: null })
  }
}

