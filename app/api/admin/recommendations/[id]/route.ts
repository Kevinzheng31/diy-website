import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { buildBilingualText } from '@/utils/i18n/autoTranslate'

type BuildSpec = Record<string, string>

function normalizeOptionalString(value: unknown): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeOptionalNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'number' || Number.isNaN(value)) return null
  return value
}

function getSpecNumber(spec: unknown, key: string): number | null {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return null
  const value = (spec as Record<string, unknown>)[key]
  if (typeof value !== 'string' || value.trim() === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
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

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const supabase = createServiceClient()
    const { id } = params
    const body = await request.json()

    const { data: existingBuild, error: existingError } = await supabase
      .from('home_recommend_builds')
      .select('*')
      .eq('id', id)
      .single()

    if (existingError || !existingBuild) {
      return NextResponse.json({ data: null, error: '方案不存在' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}

    if (body.title !== undefined) {
      const titleFields = await buildBilingualText({ zhText: body.title, manualEnText: body.title_en })
      updateData.title = titleFields.zhText
      updateData.title_zh = titleFields.zhText
      if (body.title_en || !existingBuild.title_en_manual) {
        updateData.title_en = titleFields.enText
        updateData.title_en_manual = titleFields.enManual
      }
    } else if (typeof body.title_en === 'string' && body.title_en.trim()) {
      updateData.title_en = body.title_en.trim()
      updateData.title_en_manual = true
    }

    if (body.subtitle !== undefined) {
      const subtitleFields = await buildBilingualText({ zhText: body.subtitle || '', manualEnText: body.subtitle_en })
      updateData.subtitle = subtitleFields.zhText
      updateData.subtitle_zh = subtitleFields.zhText
      if (body.subtitle_en || !existingBuild.subtitle_en_manual) {
        updateData.subtitle_en = subtitleFields.enText
        updateData.subtitle_en_manual = subtitleFields.enManual
      }
    } else if (typeof body.subtitle_en === 'string' && body.subtitle_en.trim()) {
      updateData.subtitle_en = body.subtitle_en.trim()
      updateData.subtitle_en_manual = true
    }

    if (body.description !== undefined) {
      const descriptionFields = await buildBilingualText({ zhText: body.description || '', manualEnText: body.description_en })
      updateData.description = descriptionFields.zhText
      updateData.description_zh = descriptionFields.zhText
      if (body.description_en || !existingBuild.description_en_manual) {
        updateData.description_en = descriptionFields.enText
        updateData.description_en_manual = descriptionFields.enManual
      }
    } else if (typeof body.description_en === 'string' && body.description_en.trim()) {
      updateData.description_en = body.description_en.trim()
      updateData.description_en_manual = true
    }

    if (body.cover_image !== undefined) updateData.cover_image = normalizeOptionalString(body.cover_image)
    if (body.order_index !== undefined) updateData.order_index = body.order_index
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    if (body.category_id !== undefined) {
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

      if (!category.is_active || !isBuildDomain(category.domain)) {
        return NextResponse.json({ data: null, error: '分类无效' }, { status: 400 })
      }

      const existingSpecRaw = (updateData.spec ?? existingBuild.spec ?? {}) as unknown
      const existingSpec =
        existingSpecRaw && typeof existingSpecRaw === 'object' && !Array.isArray(existingSpecRaw)
          ? (existingSpecRaw as BuildSpec)
          : {}

      updateData.spec = {
        ...existingSpec,
        _category_id: categoryId,
        _category_slug: String(category.slug || ''),
        _category_name: String(category.name || ''),
      }
    }

    const touchesPrice =
      body.price !== undefined || body.price_current !== undefined || body.price_original !== undefined

    if (touchesPrice) {
      const existingCurrent =
        getSpecNumber(existingBuild.spec, '_price_current') ?? normalizeOptionalNumber(existingBuild.price) ?? 0
      let nextCurrent = existingCurrent

      if (body.price !== undefined) {
        const next = normalizeOptionalNumber(body.price)
        if (next === null || next < 0) {
          return NextResponse.json({ data: null, error: '现价必须大于或等于 0' }, { status: 400 })
        }
        nextCurrent = next
      }

      if (body.price_current !== undefined) {
        const next = normalizeOptionalNumber(body.price_current)
        if (next === null || next < 0) {
          return NextResponse.json({ data: null, error: '现价必须大于或等于 0' }, { status: 400 })
        }
        nextCurrent = next
      }

      let nextOriginal = getSpecNumber(existingBuild.spec, '_price_original')
      if (body.price_original !== undefined) {
        nextOriginal = normalizeOptionalNumber(body.price_original)
      }

      if (nextOriginal === null) nextOriginal = nextCurrent
      if (nextOriginal < nextCurrent) {
        return NextResponse.json({ data: null, error: '原价必须大于或等于现价' }, { status: 400 })
      }

      updateData.price = nextCurrent

      const existingSpecRaw = (updateData.spec ?? existingBuild.spec ?? {}) as unknown
      const existingSpec =
        existingSpecRaw && typeof existingSpecRaw === 'object' && !Array.isArray(existingSpecRaw)
          ? (existingSpecRaw as BuildSpec)
          : {}
      updateData.spec = {
        ...existingSpec,
        _price_current: String(nextCurrent),
        _price_original: String(nextOriginal),
      }
    }

    const { data: updatedBuild, error: updateError } = await supabase
      .from('home_recommend_builds')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json({ data: null, error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({ data: updatedBuild, error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || '服务端错误' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const supabase = createServiceClient()
    const { id } = params

    const { data: deletedBuild, error: deleteError } = await supabase
      .from('home_recommend_builds')
      .delete()
      .eq('id', id)
      .select('id')
      .single()

    if (deleteError) {
      return NextResponse.json({ data: null, error: deleteError.message }, { status: 500 })
    }

    if (!deletedBuild) {
      return NextResponse.json({ data: null, error: '方案不存在' }, { status: 404 })
    }

    return NextResponse.json({ data: { id: deletedBuild.id, message: '删除成功' }, error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || '服务端错误' }, { status: 500 })
  }
}

