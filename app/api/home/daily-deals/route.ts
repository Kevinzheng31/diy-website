import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { localizeRecord } from '@/utils/i18n/common'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'

export const revalidate = 0
export const dynamic = 'force-dynamic'

function toInt(value: string | null | undefined): number | null {
  if (!value) return null
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? parsed : null
}

function relationToObject(relation: any) {
  return Array.isArray(relation) ? relation[0] : relation
}

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ data: [], error: null })
    }

    const { language, settings } = await resolveLanguageWithSettings(request)

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { searchParams } = new URL(request.url)
    const limit = toInt(searchParams.get('limit'))
    const offset = toInt(searchParams.get('offset')) || 0
    const nowISO = new Date().toISOString()

    const { data, error } = await supabase
      .from('daily_deals')
      .select(
        `
        id,
        product_id,
        original_price,
        deal_price,
        discount_percent,
        saved_amount,
        sort_order,
        is_active,
        start_at,
        end_at,
        product:products!product_id (*)
      `
      )
      .eq('is_active', true)
      .lte('start_at', nowISO)
      .order('sort_order', { ascending: true, nullsFirst: false })

    if (error) {
      return NextResponse.json({ data: [], error: null })
    }

    const rows = (data || [])
      .map((deal: any) => ({ ...deal, product: relationToObject(deal.product) }))
      .filter((deal: any) => {
        if (!deal.product?.id) return false
        if (deal.product.is_active === false) return false
        if (!deal.end_at) return true
        return new Date(deal.end_at) >= new Date(nowISO)
      })

    const uniqueByProduct = new Map<string, any>()
    for (const row of rows) {
      const pid = row.product.id
      const current = uniqueByProduct.get(pid)
      if (!current || (row.sort_order ?? 0) < (current.sort_order ?? 0)) {
        uniqueByProduct.set(pid, row)
      }
    }

    const uniqueRows = Array.from(uniqueByProduct.values()).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    const pagedRows = limit && limit > 0 ? uniqueRows.slice(offset, offset + limit) : uniqueRows.slice(offset)

    const localized = pagedRows.map((item: any) => ({
      ...item,
      product: localizeRecord(item.product, ['name', 'subtitle', 'description'], language, settings.fallback_language),
    }))

    return NextResponse.json({ data: localized, error: null })
  } catch {
    return NextResponse.json({ data: [], error: null })
  }
}

