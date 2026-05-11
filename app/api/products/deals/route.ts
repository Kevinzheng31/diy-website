import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export async function GET(request: NextRequest) {
  try {
    const { language, settings } = await resolveLanguageWithSettings(request)

    const { data: allProducts, error: queryError } = await supabaseServer
      .from('products')
      .select(
        `
        id,
        name,
        name_zh,
        name_en,
        subtitle,
        subtitle_zh,
        subtitle_en,
        brand,
        category_id,
        description,
        description_zh,
        description_en,
        price_original,
        price_current,
        stock,
        image_url,
        specs,
        created_at,
        categories: categories!fk_products_category (
          id,
          name,
          name_zh,
          name_en,
          slug
        )
      `
      )
      .or('is_active.is.null,is_active.eq.true')
      .order('created_at', { ascending: false })

    if (queryError) {
      throw queryError
    }

    const deals = (allProducts || [])
      .filter((product: any) =>
        product.price_original != null &&
        product.price_current != null &&
        product.price_original > product.price_current
      )
      .map((product: any) => {
        const localized = localizeRecord(product, ['name', 'subtitle', 'description'], language, settings.fallback_language)
        if (product.categories && typeof product.categories === 'object') {
          localized.categories = localizeRecord(product.categories, ['name'], language, settings.fallback_language)
        }
        return localized
      })

    return NextResponse.json({ data: deals, error: null })
  } catch (error: any) {
    return NextResponse.json(
      {
        data: null,
        error: {
          message: error?.message ?? '服务器错误，请稍后再试',
        },
      },
      { status: 500 }
    )
  }
}

