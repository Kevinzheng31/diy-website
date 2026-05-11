import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export const revalidate = 0
export const dynamic = 'force-dynamic'

type BuildRow = {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  cover_image: string | null
  price: number | null
  order_index: number | null
  is_active: boolean | null
  updated_at: string | null
  spec: unknown
}

function normalizeSpec(spec: unknown): Record<string, string> {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return {}
  const result: Record<string, string> = {}
  Object.entries(spec as Record<string, unknown>).forEach(([key, value]) => {
    if (typeof value === 'string' && value.trim() !== '') {
      result[key] = value.trim()
    }
  })
  return result
}

function toFiniteNumber(value: string | undefined): number | null {
  if (!value) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function mapBuildRow(row: BuildRow) {
  const spec = normalizeSpec(row.spec)
  const priceCurrent = toFiniteNumber(spec._price_current) ?? row.price ?? 0
  const priceOriginal = toFiniteNumber(spec._price_original) ?? priceCurrent

  return {
    ...row,
    price: priceCurrent,
    price_current: priceCurrent,
    price_original: priceOriginal,
    order_index: row.order_index ?? 0,
    is_active: row.is_active ?? true,
    category_id: spec._category_id ?? null,
    spec,
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ data: [], error: 'Server config error' }, { status: 500 })
    }

    const { language, settings } = await resolveLanguageWithSettings(request)

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('id, title, title_zh, title_en, subtitle, subtitle_zh, subtitle_en, description, description_zh, description_en, cover_image, price, order_index, is_active, updated_at, spec')
      .or('is_active.is.null,is_active.eq.true')
      .order('order_index', { ascending: true, nullsFirst: false })
      .order('updated_at', { ascending: false, nullsFirst: false })

    if (error) {
      return NextResponse.json({ data: [], error: error.message }, { status: 500 })
    }

    const rows = (data || []) as BuildRow[]
    const localized = rows
      .map(mapBuildRow)
      .map((row) => localizeRecord(row, ['title', 'subtitle', 'description'], language, settings.fallback_language))

    return NextResponse.json({ data: localized, error: null })
  } catch (error: any) {
    return NextResponse.json({ data: [], error: error?.message || 'Server error' }, { status: 500 })
  }
}


