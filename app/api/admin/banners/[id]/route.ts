import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { buildBilingualText } from '@/utils/i18n/autoTranslate'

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
    const admin = await verifyAdminUser(request)
    if (!admin?.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const bannerId = params.id
    const body = await request.json()
    const supabase = createServiceClient()

    const { data: current } = await supabase
      .from('banners')
      .select('title_en_manual, subtitle_en_manual')
      .eq('id', bannerId)
      .maybeSingle()

    const updateData: Record<string, any> = {}

    if (typeof body.title === 'string') {
      const titleFields = await buildBilingualText({ zhText: body.title, manualEnText: body.title_en })
      updateData.title = titleFields.zhText
      updateData.title_zh = titleFields.zhText
      if (body.title_en || !current?.title_en_manual) {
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
      if (body.subtitle_en || !current?.subtitle_en_manual) {
        updateData.subtitle_en = subtitleFields.enText
        updateData.subtitle_en_manual = subtitleFields.enManual
      }
    } else if (typeof body.subtitle_en === 'string' && body.subtitle_en.trim()) {
      updateData.subtitle_en = body.subtitle_en.trim()
      updateData.subtitle_en_manual = true
    }

    if (body.image_url !== undefined) updateData.image_url = body.image_url
    if (body.link_url !== undefined) updateData.link_url = body.link_url
    if (body.order_index !== undefined) updateData.order_index = body.order_index
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.start_time !== undefined) updateData.start_time = body.start_time
    if (body.end_time !== undefined) updateData.end_time = body.end_time

    const { data, error } = await supabase.from('banners').update(updateData).eq('id', bannerId).select().single()

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || '服务端错误' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await verifyAdminUser(request)
    if (!admin?.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const supabase = createServiceClient()
    const { error } = await supabase.from('banners').delete().eq('id', params.id)

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: { id: params.id }, error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || '服务端错误' }, { status: 500 })
  }
}

