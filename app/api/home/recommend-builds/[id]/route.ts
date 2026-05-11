import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export const revalidate = 0
export const dynamic = 'force-dynamic'

function normalizeSpec(spec: unknown): Record<string, string> {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return {}
  const result: Record<string, string> = {}
  Object.entries(spec as Record<string, unknown>).forEach(([key, value]) => {
    if (typeof value === 'string' && value.trim()) {
      result[key] = value.trim()
    }
  })
  return result
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ data: null, error: null }, { status: 404 })
    }

    const { language, settings } = await resolveLanguageWithSettings(request)

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('*')
      .eq('id', params.id)
      .or('is_active.is.null,is_active.eq.true')
      .single()

    if (error || !data) {
      return NextResponse.json({ data: null, error: null }, { status: 404 })
    }

    const spec = normalizeSpec((data as any).spec)
    const priceCurrent = toFiniteNumber(spec._price_current) ?? toFiniteNumber((data as any).price_current) ?? toFiniteNumber((data as any).price) ?? 0
    const priceOriginal = toFiniteNumber(spec._price_original) ?? toFiniteNumber((data as any).price_original) ?? priceCurrent
    const localized = localizeRecord(data as any, ['title', 'subtitle', 'description'], language, settings.fallback_language)

    return NextResponse.json({
      data: {
        ...localized,
        price: priceCurrent,
        price_current: priceCurrent,
        price_original: priceOriginal,
        category_id: spec._category_id ?? (data as any).category_id ?? null,
        spec,
      },
      error: null,
    })
  } catch {
    return NextResponse.json({ data: null, error: null }, { status: 404 })
  }
}

