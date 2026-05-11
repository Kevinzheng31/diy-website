import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { getDerivedStatus } from '@/utils/productAvailability'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { localizeRecord } from '@/utils/i18n/common'

export const revalidate = 0
export const dynamic = 'force-dynamic'

function normalizeDomainFilter(domainParam: string | null): string[] | null {
  if (!domainParam) return null
  const mapping: Record<string, string[]> = {
    parts: ['parts', 'part'],
    part: ['parts', 'part'],
    builds: ['builds', 'build'],
    build: ['builds', 'build'],
    peripherals: ['peripherals', 'peripheral'],
    peripheral: ['peripherals', 'peripheral'],
  }
  return mapping[domainParam] || null
}

async function resolveCategoryIdsBySlugs(categorySlugs: string[]): Promise<string[]> {
  if (categorySlugs.length === 0) return []

  const categoryFilterIds: string[] = []

  const { data: categoriesBySlug } = await supabaseServer
    .from('categories')
    .select('id, slug')
    .in('slug', categorySlugs)

  if (categoriesBySlug?.length) {
    for (const cat of categoriesBySlug) {
      const { data: children } = await supabaseServer.from('categories').select('id').eq('parent_id', cat.id)
      if (children && children.length > 0) {
        categoryFilterIds.push(...children.map((c: { id: string }) => c.id))
      } else {
        categoryFilterIds.push(cat.id)
      }
    }
  }

  if (categoryFilterIds.length === 0) {
    const domainMapping: Record<string, string[]> = {
      peripherals: ['peripherals', 'peripheral'],
      peripheral: ['peripherals', 'peripheral'],
      parts: ['parts', 'part'],
      part: ['parts', 'part'],
      builds: ['builds', 'build'],
      build: ['builds', 'build'],
    }

    for (const slug of categorySlugs) {
      const domains = domainMapping[slug] ?? [slug]
      const { data: byDomain } = await supabaseServer.from('categories').select('id').in('domain', domains)
      if (byDomain?.length) {
        categoryFilterIds.push(...byDomain.map((c: { id: string }) => c.id))
      }
    }
  }

  return Array.from(new Set(categoryFilterIds))
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const categoryParam = searchParams.get('category')
    const domainParam = searchParams.get('domain')
    const minPrice = searchParams.get('min_price')
    const maxPrice = searchParams.get('max_price')
    const sortParam = searchParams.get('sort')

    const { language, settings } = await resolveLanguageWithSettings(request)

    const categorySlugs = categoryParam
      ? categoryParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []

    let query = supabaseServer
      .from('products')
      .select(
        `
        *,
        category:categories!products_category_id_fkey (
          id,
          name,
          name_zh,
          name_en,
          slug,
          domain
        )
      `
      )
      .or('is_active.is.null,is_active.eq.true')

    if (sortParam === 'new') {
      query = query.order('published_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false })
    } else {
      query = query.order('created_at', { ascending: false })
    }

    const domainFilter = normalizeDomainFilter(domainParam)
    if (domainFilter) {
      query = query.in('domain', domainFilter)
    }

    if (minPrice) {
      const min = parseFloat(minPrice)
      if (!Number.isNaN(min)) {
        query = query.gte('price_current', min)
      }
    }

    if (maxPrice) {
      const max = parseFloat(maxPrice)
      if (!Number.isNaN(max)) {
        query = query.lte('price_current', max)
      }
    }

    if (categorySlugs.length > 0) {
      const categoryIds = await resolveCategoryIdsBySlugs(categorySlugs)
      if (categoryIds.length > 0) {
        query = query.in('category_id', categoryIds)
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

    const processedData = (data || []).map((product: any) => {
      const imagesArray = Array.isArray(product.images) ? product.images : []
      const firstImageFromImages =
        imagesArray.find((img: any) => typeof img?.url === 'string' && img.url.trim().length > 0)?.url || null
      const imageUrl = product.main_image_url || product.image_url || firstImageFromImages || null

      const gallery: string[] = Array.isArray(product.gallery) ? product.gallery : []

      const derivedStatus = getDerivedStatus({
        is_active: product.is_active,
        stock: product.stock,
        scheduled_at: product.scheduled_at || null,
      })

      const localizedProduct = localizeRecord(product, ['name', 'subtitle', 'description'], language, settings.fallback_language)

      if (product.category && typeof product.category === 'object') {
        const localizedCategory = localizeRecord(product.category, ['name'], language, settings.fallback_language)

        return {
          ...localizedProduct,
          category: localizedCategory.name || 'Uncategorized',
          category_slug: localizedCategory.slug,
          category_id: localizedCategory.id || product.category_id,
          product_domain: product.domain ?? localizedCategory.domain ?? 'part',
          main_image_url: imageUrl,
          image_url: imageUrl,
          gallery,
          derived_status: derivedStatus,
        }
      }

      return {
        ...localizedProduct,
        category: 'Uncategorized',
        category_slug: null,
        category_id: product.category_id || null,
        product_domain: product.domain || 'part',
        main_image_url: imageUrl,
        image_url: imageUrl,
        gallery,
        derived_status: derivedStatus,
      }
    })

    return NextResponse.json({ data: processedData, error: null })
  } catch (error: any) {
    return NextResponse.json(
      {
        data: null,
        error: {
          message: error?.message || 'Server error',
        },
      },
      { status: 500 }
    )
  }
}


