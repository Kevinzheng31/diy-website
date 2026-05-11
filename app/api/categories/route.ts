import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { buildNavCategoryGroups } from '@/lib/data/categories'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'
import type { CategoriesByDomain, ProductDomain } from '@/types/category'

export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const grouped = searchParams.get('grouped') === 'true'
    const forNav = searchParams.get('for') === 'nav'
    const domainFilter = searchParams.get('domain') as ProductDomain | null

    const { language, settings } = await resolveLanguageWithSettings(request)

    let query = supabaseServer
      .from('categories')
      .select('id, name, name_zh, name_en, slug, domain, sort_order, image_url, icon_url, is_active, created_at, updated_at')
      .eq('is_active', true)
      .order('domain', { ascending: true })
      .order('sort_order', { ascending: true, nullsFirst: false })

    if (domainFilter) {
      const domainMapping: Record<string, string[]> = {
        parts: ['parts', 'part'],
        part: ['parts', 'part'],
        builds: ['builds', 'build'],
        build: ['builds', 'build'],
        peripherals: ['peripherals', 'peripheral'],
        peripheral: ['peripherals', 'peripheral'],
      }
      const validDomains = domainMapping[domainFilter]
      if (validDomains) {
        query = query.in('domain', validDomains)
      } else {
        query = query.eq('domain', domainFilter)
      }
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json(
        {
          data: null,
          error: {
            message: error.message,
            hint: error.hint || 'Query failed',
          },
        },
        { status: 500 }
      )
    }

    const bySlug = new Map<string, any>()
    for (const category of data || []) {
      const slug = (category.slug || '').trim()
      if (!slug || bySlug.has(slug)) continue
      bySlug.set(slug, localizeRecord(category, ['name'], language, settings.fallback_language))
    }

    const processedData = Array.from(bySlug.values()).sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999))

    if (forNav) {
      const navGroups = buildNavCategoryGroups(processedData)
      return NextResponse.json({ data: navGroups, error: null })
    }

    if (grouped) {
      const groupedData: CategoriesByDomain = {
        part: processedData.filter((c) => String(c.domain || '') === 'part' || String(c.domain || '') === 'parts'),
        build: processedData.filter((c) => String(c.domain || '') === 'build' || String(c.domain || '') === 'builds'),
        peripheral: processedData.filter((c) => String(c.domain || '') === 'peripheral' || String(c.domain || '') === 'peripherals'),
      }
      return NextResponse.json({ data: groupedData, error: null })
    }

    return NextResponse.json({ data: processedData, error: null })
  } catch (error: any) {
    return NextResponse.json(
      {
        data: null,
        error: {
          message: error?.message || '服务器错误，请稍后再试',
        },
      },
      { status: 500 }
    )
  }
}


