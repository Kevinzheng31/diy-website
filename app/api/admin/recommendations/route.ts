import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { buildBilingualText } from '@/utils/i18n/autoTranslate'

function normalizeOptionalString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeOptionalNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'number' || Number.isNaN(value)) return null
  return value
}

function isBuildDomain(domain: unknown): boolean {
  return domain === 'build' || domain === 'builds'
}

function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing Supabase service credentials')
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function GET(request: NextRequest) {
  try {
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('home_recommend_builds')
      .select('*')
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: data || [], error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || '服务端错误' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const supabase = createServiceClient()

    const body = await request.json()

    const title = normalizeOptionalString(body.title)
    if (!title) {
      return NextResponse.json({ data: null, error: '标题不能为空' }, { status: 400 })
    }

    const categoryId = normalizeOptionalString(body.category_id)
    if (!categoryId) {
      return NextResponse.json({ data: null, error: '分类不能为空' }, { status: 400 })
    }

    const { data: category, error: categoryError } = await supabase
      .from('categories')
      .select('id, name, slug, domain, is_active')
      .eq('id', categoryId)
      .single()

    if (categoryError || !category) {
      return NextResponse.json({ data: null, error: '分类不存在' }, { status: 400 })
    }

    if (!category.is_active) {
      return NextResponse.json({ data: null, error: '分类已禁用' }, { status: 400 })
    }

    if (!isBuildDomain(category.domain)) {
      return NextResponse.json({ data: null, error: '分类必须属于整机域(build/builds)' }, { status: 400 })
    }

    let orderIndex = body.order_index
    if (!Number.isInteger(orderIndex)) {
      const { data: maxBuild } = await supabase
        .from('home_recommend_builds')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1)
        .maybeSingle()
      orderIndex = maxBuild ? (maxBuild.order_index || 0) + 1 : 0
    }

    const priceCurrent = normalizeOptionalNumber(body.price_current ?? body.price)
    if (priceCurrent === null || priceCurrent < 0) {
      return NextResponse.json({ data: null, error: '现价必须大于或等于 0' }, { status: 400 })
    }

    const priceOriginalRaw = normalizeOptionalNumber(body.price_original)
    const priceOriginal = priceOriginalRaw ?? priceCurrent

    if (priceOriginal < priceCurrent) {
      return NextResponse.json({ data: null, error: '原价必须大于或等于现价' }, { status: 400 })
    }

    const titleFields = await buildBilingualText({ zhText: body.title, manualEnText: body.title_en })
    const subtitleFields = await buildBilingualText({ zhText: body.subtitle || '', manualEnText: body.subtitle_en })
    const descriptionFields = await buildBilingualText({ zhText: body.description || '', manualEnText: body.description_en })

    const { data, error } = await supabase
      .from('home_recommend_builds')
      .insert({
        title: titleFields.zhText,
        title_zh: titleFields.zhText,
        title_en: titleFields.enText,
        title_en_manual: titleFields.enManual,
        subtitle: subtitleFields.zhText,
        subtitle_zh: subtitleFields.zhText,
        subtitle_en: subtitleFields.enText,
        subtitle_en_manual: subtitleFields.enManual,
        description: descriptionFields.zhText,
        description_zh: descriptionFields.zhText,
        description_en: descriptionFields.enText,
        description_en_manual: descriptionFields.enManual,
        cover_image: normalizeOptionalString(body.cover_image),
        price: priceCurrent,
        order_index: orderIndex,
        is_active: body.is_active !== false,
        spec: {
          ...(body.spec || {}),
          _category_id: categoryId,
          _category_slug: String(category.slug || ''),
          _category_name: String(category.name || ''),
          _price_current: String(priceCurrent),
          _price_original: String(priceOriginal),
        },
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, error: null }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || '服务端错误' }, { status: 500 })
  }
}

