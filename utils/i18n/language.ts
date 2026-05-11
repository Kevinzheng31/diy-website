import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  DEFAULT_SITE_LANGUAGE_SETTINGS,
  LANGUAGE_COOKIE_KEY,
  SUPPORTED_LANGUAGES,
  type AppLanguage,
  type SiteLanguageSettings,
} from './types'
import { normalizeLanguage } from './common'

type RawSiteSettings = {
  default_language?: unknown
  fallback_language?: unknown
  auto_translate_enabled?: unknown
  visitor_switch_enabled?: unknown
  allow_user_language_switch?: unknown
  supported_languages?: unknown
}

export function getRequestLanguage(request: NextRequest, fallback: AppLanguage = 'zh'): AppLanguage {
  const queryLang = request.nextUrl.searchParams.get('lang')
  if (queryLang) return normalizeLanguage(queryLang, fallback)

  const cookieLang = request.cookies.get(LANGUAGE_COOKIE_KEY)?.value
  if (cookieLang) return normalizeLanguage(cookieLang, fallback)

  const acceptLanguage = request.headers.get('accept-language') || ''
  if (acceptLanguage.toLowerCase().startsWith('en')) return 'en'
  return fallback
}

export async function getCookieLanguageFromServer(fallback: AppLanguage = 'zh'): Promise<AppLanguage> {
  const lang = cookies().get(LANGUAGE_COOKIE_KEY)?.value
  return normalizeLanguage(lang, fallback)
}

export function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return null
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function normalizeSiteSettings(raw: RawSiteSettings | null | undefined): SiteLanguageSettings {
  if (!raw) return DEFAULT_SITE_LANGUAGE_SETTINGS

  const supported = Array.isArray(raw.supported_languages)
    ? raw.supported_languages.map((item) => normalizeLanguage(item, 'zh'))
    : ['zh', 'en']
  const deduped = Array.from(new Set(supported)).filter((item): item is AppLanguage =>
    SUPPORTED_LANGUAGES.includes(item as AppLanguage)
  )

  const visitorSwitch =
    typeof raw.allow_user_language_switch === 'boolean'
      ? raw.allow_user_language_switch
      : raw.visitor_switch_enabled !== false

  return {
    default_language: normalizeLanguage(raw.default_language, 'zh'),
    fallback_language: normalizeLanguage(raw.fallback_language, 'zh'),
    auto_translate_enabled: Boolean(raw.auto_translate_enabled),
    visitor_switch_enabled: visitorSwitch,
    supported_languages: deduped.length > 0 ? deduped : ['zh', 'en'],
  }
}

async function readSiteSettings(supabase: any): Promise<RawSiteSettings | null> {
  const modern = await supabase
    .from('site_settings')
    .select('default_language, allow_user_language_switch, fallback_language, auto_translate_enabled, supported_languages')
    .eq('id', 1)
    .maybeSingle()

  if (!modern.error && modern.data) {
    return modern.data as RawSiteSettings
  }

  const legacy = await supabase
    .from('site_settings')
    .select('default_language, visitor_switch_enabled, fallback_language, auto_translate_enabled, supported_languages')
    .eq('singleton', true)
    .maybeSingle()

  if (!legacy.error && legacy.data) {
    return legacy.data as RawSiteSettings
  }

  return null
}

export async function getSiteLanguageSettings(): Promise<SiteLanguageSettings> {
  const supabase = createServiceClient()
  if (!supabase) return DEFAULT_SITE_LANGUAGE_SETTINGS

  try {
    const raw = await readSiteSettings(supabase)
    return normalizeSiteSettings(raw)
  } catch {
    return DEFAULT_SITE_LANGUAGE_SETTINGS
  }
}

export async function resolveLanguageWithSettings(request: NextRequest): Promise<{
  language: AppLanguage
  settings: SiteLanguageSettings
}> {
  const settings = await getSiteLanguageSettings()
  const fallback = settings.fallback_language || 'zh'
  const language = getRequestLanguage(request, settings.default_language || fallback)
  return { language, settings }
}
