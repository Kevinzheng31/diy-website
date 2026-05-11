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

export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminUser(request)
    if (!admin?.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const supabase = createServiceClient()
    const { data, error } = await supabase.from('banners').select('*').order('order_index', { ascending: true })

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
    const admin = await verifyAdminUser(request)
    if (!admin?.isAdmin) {
      return NextResponse.json({ data: null, error: '无权限访问' }, { status: 403 })
    }

    const body = await request.json()

    if (!body.title || !body.image_url) {
      return NextResponse.json({ data: null, error: '标题和图片 URL 为必填项' }, { status: 400 })
    }

    const titleFields = await buildBilingualText({ zhText: body.title, manualEnText: body.title_en })
    const subtitleFields = await buildBilingualText({ zhText: body.subtitle, manualEnText: body.subtitle_en })

    const supabase = createServiceClient()

    let orderIndex = body.order_index
    if (!Number.isFinite(orderIndex)) {
      const { data: maxBanner } = await supabase
        .from('banners')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1)
        .maybeSingle()
      orderIndex = maxBanner ? (maxBanner.order_index || 0) + 1 : 0
    }

    const { data, error } = await supabase
      .from('banners')
      .insert({
        title: titleFields.zhText,
        title_zh: titleFields.zhText,
        title_en: titleFields.enText,
        title_en_manual: titleFields.enManual,
        subtitle: subtitleFields.zhText,
        subtitle_zh: subtitleFields.zhText,
        subtitle_en: subtitleFields.enText,
        subtitle_en_manual: subtitleFields.enManual,
        image_url: body.image_url,
        link_url: body.link_url || null,
        order_index: orderIndex,
        is_active: body.is_active !== false,
        start_time: body.start_time || null,
        end_time: body.end_time || null,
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

