import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { DEFAULT_SITE_LANGUAGE_SETTINGS, type AppLanguage } from '@/utils/i18n/types'
import { normalizeLanguage } from '@/utils/i18n/common'

type AdminLanguageSettings = {
  default_language: AppLanguage
  allow_user_language_switch: boolean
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

function normalizeAdminSettings(input: any): AdminLanguageSettings {
  return {
    default_language: normalizeLanguage(input?.default_language, 'zh'),
    allow_user_language_switch: input?.allow_user_language_switch !== false,
  }
}

function toResponseShape(data: any): AdminLanguageSettings {
  return {
    default_language: normalizeLanguage(data?.default_language, 'zh'),
    allow_user_language_switch:
      typeof data?.allow_user_language_switch === 'boolean'
        ? data.allow_user_language_switch
        : data?.visitor_switch_enabled !== false,
  }
}

export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminUser(request)
    if (!admin?.isAdmin) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const { data, error } = await supabase
      .from('site_settings')
      .select('id, default_language, allow_user_language_switch, visitor_switch_enabled')
      .eq('id', 1)
      .maybeSingle()

    if (error) {
      return NextResponse.json(
        {
          data: {
            default_language: DEFAULT_SITE_LANGUAGE_SETTINGS.default_language,
            allow_user_language_switch: DEFAULT_SITE_LANGUAGE_SETTINGS.visitor_switch_enabled,
          },
          error: null,
        },
        { status: 200 }
      )
    }

    return NextResponse.json({ data: toResponseShape(data), error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || 'Failed to load settings' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await verifyAdminUser(request)
    if (!admin?.isAdmin) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const settings = normalizeAdminSettings(body)
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('site_settings')
      .upsert(
        {
          id: 1,
          default_language: settings.default_language,
          allow_user_language_switch: settings.allow_user_language_switch,
          visitor_switch_enabled: settings.allow_user_language_switch,
          fallback_language: 'zh',
          auto_translate_enabled: false,
        },
        { onConflict: 'id' }
      )
      .select('id, default_language, allow_user_language_switch, visitor_switch_enabled')
      .single()

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: toResponseShape(data), error: null })
  } catch (error: any) {
    return NextResponse.json({ data: null, error: error?.message || 'Failed to save settings' }, { status: 500 })
  }
}

