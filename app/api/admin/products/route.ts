/**
 * 管理员 API: 商品管理
 * POST /api/admin/products - 新建商品（按 products 真实字段写入）
 * GET /api/admin/products - 获取商品列表（管理员可看所有状态）
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import {
  successResponse,
  errorResponse,
  isValidDomain,
  isValidStatus,
} from '@/lib/specsValidator'
import { buildBilingualText } from '@/utils/i18n/autoTranslate'

function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

type ProductImage = {
  url: string
  alt?: string
  sort_order?: number
}

interface CreateProductRequest {
  name: string
  name_en?: string | null
  brand?: string | null
  category_id: string
  price_original?: number | null
  price_current: number
  price?: number | null
  stock?: number | null
  description?: string | null
  description_en?: string | null
  subtitle?: string | null
  subtitle_en?: string | null
  currency?: string | null
  domain?: string | null
  type_code?: string | null
  component_type?: string | null
  is_active?: boolean
  main_image_url?: string | null
  image_url?: string | null
  gallery?: string[] | null
  images?: ProductImage[] | null
  specs?: Record<string, unknown> | null
  scheduled_at?: string | null
  published_at?: string | null
  socket?: string | null
  chipset?: string | null
  ram_type?: string | null
  ram_speed?: number | null
  capacity_gb?: number | null
  form_factor?: string | null
  pcie_version?: string | null
  vram_gb?: number | null
  tdp?: number | null
  psu_wattage?: number | null
  performance_score?: number | null
  benchmark_score?: number | null
  value_score?: number | null
  is_latest?: boolean
  is_deprecated?: boolean
  price_source?: string | null
  price_last_updated?: string | null
}

function normalizeString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? num : null
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  return fallback
}

function normalizeImageUrl(value: unknown): string | null {
  return normalizeString(value)
}

function normalizeGallery(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => normalizeString(item))
    .filter((item): item is string => Boolean(item))
}

function normalizeImages(value: unknown): ProductImage[] {
  if (!Array.isArray(value)) return []

  const normalized: ProductImage[] = []

  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const entry = item as ProductImage
    const url = normalizeString(entry.url)
    if (!url) continue

    normalized.push({
      url,
      alt: normalizeString(entry.alt) || undefined,
      sort_order: Number.isFinite(Number(entry.sort_order)) ? Number(entry.sort_order) : undefined,
    })
  }

  return normalized
}

function buildImageFields(body: CreateProductRequest, fallbackAlt: string) {
  const inputMain = normalizeImageUrl(body.main_image_url)
  const inputCompat = normalizeImageUrl(body.image_url)
  const galleryUrls = normalizeGallery(body.gallery)
  const inputImages = normalizeImages(body.images)
  const imageUrlsFromImages = inputImages.map((img) => img.url)

  const merged = [inputMain, inputCompat, ...galleryUrls, ...imageUrlsFromImages]
    .filter((url): url is string => Boolean(url))
    .filter((url, index, arr) => arr.indexOf(url) === index)

  const finalMain = inputMain || inputCompat || merged[0] || null
  const finalGallery = merged.filter((url) => url !== finalMain)

  const finalImages = [finalMain, ...finalGallery]
    .filter((url): url is string => Boolean(url))
    .map((url, index) => ({
      url,
      alt: fallbackAlt,
      sort_order: index,
    }))

  return {
    main_image_url: finalMain,
    image_url: finalMain,
    gallery: finalGallery,
    images: finalImages,
  }
}

export async function GET(request: NextRequest) {
  try {
    const adminResult = await verifyAdminUser(request)
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(errorResponse('UNAUTHORIZED', '需要管理员权限'), { status: 401 })
    }

    const supabase = createServiceClient()

    const { searchParams } = new URL(request.url)
    const domain = searchParams.get('domain')
    const typeCode = searchParams.get('type_code')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('page_size') || '20')
    const search = searchParams.get('search')

    let query = supabase
      .from('products')
      .select(
        `
        *,
        category:categories!products_category_id_fkey (id, name, slug, domain)
      `,
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })

    if (domain && isValidDomain(domain)) {
      query = query.eq('domain', domain)
    }
    if (typeCode) {
      query = query.eq('type_code', typeCode)
    }
    if (status && isValidStatus(status)) {
      query = query.eq('is_active', status === 'active')
    }
    if (search) {
      query = query.ilike('name', `%${search}%`)
    }

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      console.error('获取商品列表失败:', error)
      return NextResponse.json(errorResponse('DB_ERROR', '获取商品列表失败'), { status: 500 })
    }

    return NextResponse.json(
      successResponse({
        items: data || [],
        total: count || 0,
        page,
        pageSize,
        totalPages: Math.ceil((count || 0) / pageSize),
      })
    )
  } catch (error) {
    console.error('products GET API 错误:', error)
    return NextResponse.json(errorResponse('SERVER_ERROR', '服务器内部错误'), { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminResult = await verifyAdminUser(request)
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(errorResponse('UNAUTHORIZED', '需要管理员权限'), { status: 401 })
    }

    const supabase = createServiceClient()
    const body: CreateProductRequest = await request.json()
    const errors: Record<string, string> = {}

    const name = normalizeString(body.name)
    const categoryId = normalizeString(body.category_id)
    const priceCurrent = normalizeNumber(body.price_current)
    const priceOriginal = normalizeNumber(body.price_original)
    const stock = normalizeNumber(body.stock) ?? 0

    if (!name) {
      errors.name = '商品名称不能为空'
    }

    if (!categoryId) {
      errors.category_id = '分类不能为空'
    }

    if (priceCurrent === null || priceCurrent <= 0) {
      errors.price_current = '现价必须大于 0'
    }

    if (priceOriginal !== null && priceOriginal < (priceCurrent || 0)) {
      errors.price_original = '原价不能小于现价'
    }

    if (!Number.isInteger(stock) || stock < 0) {
      errors.stock = '库存必须是大于等于 0 的整数'
    }

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(errorResponse('VALIDATION_ERROR', '请求参数验证失败', errors), {
        status: 400,
      })
    }

    const { data: category, error: categoryError } = await supabase
      .from('categories')
      .select('id, name, domain, is_active')
      .eq('id', categoryId)
      .single()

    if (categoryError || !category) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          category_id: `category_id "${categoryId}" 不存在`,
        }),
        { status: 400 }
      )
    }

    if (!category.is_active) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          category_id: '分类已禁用，无法新增商品',
        }),
        { status: 400 }
      )
    }

    const requestedDomain = normalizeString(body.domain)
    if (requestedDomain && category.domain && requestedDomain !== category.domain) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          domain: `domain 不匹配: 商品 domain (${requestedDomain}) != 分类 domain (${category.domain})`,
        }),
        { status: 400 }
      )
    }

    const finalDomain = requestedDomain || category.domain || null
    const isActive = normalizeBoolean(body.is_active, true)
    const nowIso = new Date().toISOString()
    const zhName = normalizeString(body.name) || ''
    const zhSubtitle = normalizeString(body.subtitle)
    const zhDescription = normalizeString(body.description)

    const [nameI18n, subtitleI18n, descriptionI18n] = await Promise.all([
      buildBilingualText({ zhText: zhName, manualEnText: normalizeString(body.name_en) }),
      buildBilingualText({ zhText: zhSubtitle || '', manualEnText: normalizeString(body.subtitle_en) }),
      buildBilingualText({ zhText: zhDescription || '', manualEnText: normalizeString(body.description_en) }),
    ])

    const imageFields = buildImageFields(body, zhName || 'Product image')

    if (!imageFields.main_image_url) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          main_image_url: '主图不能为空',
        }),
        { status: 400 }
      )
    }

    const payload: Record<string, unknown> = {
      name,
      name_zh: nameI18n.zhText,
      name_en: nameI18n.enText,
      name_en_manual: nameI18n.enManual,
      brand: normalizeString(body.brand),
      category_id: categoryId,
      price_current: priceCurrent,
      price_original: priceOriginal,
      price: priceCurrent,
      stock,
      description: descriptionI18n.zhText,
      description_zh: descriptionI18n.zhText,
      description_en: descriptionI18n.enText,
      description_en_manual: descriptionI18n.enManual,
      subtitle: subtitleI18n.zhText,
      subtitle_zh: subtitleI18n.zhText,
      subtitle_en: subtitleI18n.enText,
      subtitle_en_manual: subtitleI18n.enManual,
      currency: normalizeString(body.currency) || 'USD',
      domain: finalDomain,
      type_code: normalizeString(body.type_code),
      component_type: normalizeString(body.component_type),
      is_active: isActive,
      main_image_url: imageFields.main_image_url,
      image_url: imageFields.image_url,
      gallery: imageFields.gallery,
      images: imageFields.images,
      specs: body.specs && typeof body.specs === 'object' ? body.specs : {},
      scheduled_at: normalizeString(body.scheduled_at),
      published_at: normalizeString(body.published_at) || (isActive ? nowIso : null),
      socket: normalizeString(body.socket),
      chipset: normalizeString(body.chipset),
      ram_type: normalizeString(body.ram_type),
      ram_speed: normalizeNumber(body.ram_speed),
      capacity_gb: normalizeNumber(body.capacity_gb),
      form_factor: normalizeString(body.form_factor),
      pcie_version: normalizeString(body.pcie_version),
      vram_gb: normalizeNumber(body.vram_gb),
      tdp: normalizeNumber(body.tdp),
      psu_wattage: normalizeNumber(body.psu_wattage),
      performance_score: normalizeNumber(body.performance_score),
      benchmark_score: normalizeNumber(body.benchmark_score),
      value_score: normalizeNumber(body.value_score),
      is_latest: normalizeBoolean(body.is_latest, true),
      is_deprecated: normalizeBoolean(body.is_deprecated, false),
      price_last_updated: normalizeString(body.price_last_updated) || nowIso,
      price_source: normalizeString(body.price_source) || 'admin_manual',
    }

    const { data: product, error: insertError } = await supabase
      .from('products')
      .insert([payload])
      .select(
        `
        *,
        category:categories!products_category_id_fkey (id, name, slug, domain)
      `
      )
      .single()

    if (insertError) {
      console.error('插入商品失败:', insertError)
      return NextResponse.json(errorResponse('DB_ERROR', `创建商品失败: ${insertError.message}`), {
        status: 500,
      })
    }

    return NextResponse.json(successResponse(product), { status: 201 })
  } catch (error) {
    console.error('products POST API 错误:', error)
    return NextResponse.json(errorResponse('SERVER_ERROR', '服务器内部错误'), { status: 500 })
  }
}

