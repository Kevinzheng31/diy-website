import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { successResponse, errorResponse, isValidDomain } from '@/lib/specsValidator'
import { buildBilingualText } from '@/utils/i18n/autoTranslate'

type CategoryPayload = {
  id?: string
  name?: string
  name_en?: string
  slug?: string
  domain?: string
  sort_order?: number
  image_url?: string | null
  icon_url?: string | null
  is_active?: boolean
}

function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase service credentials')
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function verifyAdmin(request: NextRequest) {
  const adminResult = await verifyAdminUser(request)
  if (!adminResult || !adminResult.isAdmin) {
    return NextResponse.json(errorResponse('UNAUTHORIZED', '需要管理员权限'), { status: 401 })
  }
  return null
}

export async function GET(request: NextRequest) {
  try {
    const denied = await verifyAdmin(request)
    if (denied) return denied

    const supabase = createServiceClient()
    const { searchParams } = new URL(request.url)
    const domain = searchParams.get('domain')
    const activeOnly = searchParams.get('active_only') !== 'false'

    let query = supabase
      .from('categories')
      .select('*')
      .order('domain')
      .order('sort_order')

    if (domain && isValidDomain(domain)) {
      query = query.eq('domain', domain)
    }

    if (activeOnly) {
      query = query.eq('is_active', true)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json(errorResponse('DB_ERROR', '获取分类失败'), { status: 500 })
    }

    return NextResponse.json(successResponse(data || []))
  } catch (error: any) {
    return NextResponse.json(errorResponse('SERVER_ERROR', error?.message || '服务器内部错误'), { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const denied = await verifyAdmin(request)
    if (denied) return denied

    const body: CategoryPayload = await request.json()
    if (!body.name?.trim() || !body.slug?.trim()) {
      return NextResponse.json(errorResponse('VALIDATION_ERROR', 'name 和 slug 为必填项'), { status: 400 })
    }

    const bilingual = await buildBilingualText({
      zhText: body.name,
      manualEnText: body.name_en,
    })

    const payload = {
      name: bilingual.zhText,
      name_zh: bilingual.zhText,
      name_en: bilingual.enText,
      name_en_manual: bilingual.enManual,
      slug: body.slug.trim().toLowerCase(),
      domain: body.domain || 'part',
      sort_order: Number.isFinite(body.sort_order as number) ? Number(body.sort_order) : 0,
      image_url: body.image_url || null,
      icon_url: body.icon_url || null,
      is_active: body.is_active !== false,
    }

    const supabase = createServiceClient()
    const { data, error } = await supabase.from('categories').insert(payload).select().single()

    if (error) {
      return NextResponse.json(errorResponse('DB_ERROR', error.message), { status: 500 })
    }

    return NextResponse.json(successResponse(data), { status: 201 })
  } catch (error: any) {
    return NextResponse.json(errorResponse('SERVER_ERROR', error?.message || '服务器内部错误'), { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const denied = await verifyAdmin(request)
    if (denied) return denied

    const body: CategoryPayload = await request.json()
    if (!body.id) {
      return NextResponse.json(errorResponse('VALIDATION_ERROR', 'id 为必填项'), { status: 400 })
    }

    const supabase = createServiceClient()

    const { data: current } = await supabase
      .from('categories')
      .select('name, name_en, name_en_manual')
      .eq('id', body.id)
      .maybeSingle()

    const updateData: Record<string, any> = {}

    if (typeof body.name === 'string') {
      const bilingual = await buildBilingualText({
        zhText: body.name,
        manualEnText: body.name_en,
      })

      updateData.name = bilingual.zhText
      updateData.name_zh = bilingual.zhText
      if (body.name_en || !current?.name_en_manual) {
        updateData.name_en = bilingual.enText
        updateData.name_en_manual = bilingual.enManual
      }
    } else if (typeof body.name_en === 'string' && body.name_en.trim()) {
      updateData.name_en = body.name_en.trim()
      updateData.name_en_manual = true
    }

    if (typeof body.slug === 'string') updateData.slug = body.slug.trim().toLowerCase()
    if (typeof body.domain === 'string') updateData.domain = body.domain
    if (typeof body.sort_order === 'number') updateData.sort_order = body.sort_order
    if (body.image_url !== undefined) updateData.image_url = body.image_url || null
    if (body.icon_url !== undefined) updateData.icon_url = body.icon_url || null
    if (typeof body.is_active === 'boolean') updateData.is_active = body.is_active

    const { data, error } = await supabase
      .from('categories')
      .update(updateData)
      .eq('id', body.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json(errorResponse('DB_ERROR', error.message), { status: 500 })
    }

    return NextResponse.json(successResponse(data))
  } catch (error: any) {
    return NextResponse.json(errorResponse('SERVER_ERROR', error?.message || '服务器内部错误'), { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const denied = await verifyAdmin(request)
    if (denied) return denied

    const body: CategoryPayload = await request.json()
    if (!body.id) {
      return NextResponse.json(errorResponse('VALIDATION_ERROR', 'id 为必填项'), { status: 400 })
    }

    const supabase = createServiceClient()
    const { error } = await supabase.from('categories').delete().eq('id', body.id)

    if (error) {
      return NextResponse.json(errorResponse('DB_ERROR', error.message), { status: 500 })
    }

    return NextResponse.json(successResponse({ deleted: true }))
  } catch (error: any) {
    return NextResponse.json(errorResponse('SERVER_ERROR', error?.message || '服务器内部错误'), { status: 500 })
  }
}

