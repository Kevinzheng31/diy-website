import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export const revalidate = 0
export const dynamic = 'force-dynamic'

function relationToObject(relation: any) {
  return Array.isArray(relation) ? relation[0] : relation
}

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ data: [], total: 0, error: null })
    }

    const { language, settings } = await resolveLanguageWithSettings(request)

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data, error } = await supabase
      .from('home_hot_products')
      .select(`*, product:products!product_id (*)`)
      .eq('is_active', true)
      .order('order_index', { ascending: true })

    if (error) {
      return NextResponse.json({ data: [], total: 0, error: null })
    }

    const activeHotProducts = (data || [])
      .map((item: any) => ({ ...item, product: relationToObject(item.product) }))
      .filter((item: any) => item.product?.id && item.product?.is_active !== false)
      .map((item: any) => ({
        ...item,
        product: localizeRecord(item.product, ['name', 'subtitle', 'description'], language, settings.fallback_language),
      }))

    return NextResponse.json({
      data: activeHotProducts,
      total: activeHotProducts.length,
      error: null,
    })
  } catch {
    return NextResponse.json({ data: [], total: 0, error: null })
  }
}

