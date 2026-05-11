export const SUPPORTED_LANGUAGES = ['zh', 'en'] as const

export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number]

export interface SiteLanguageSettings {
  default_language: AppLanguage
  fallback_language: AppLanguage
  auto_translate_enabled: boolean
  visitor_switch_enabled: boolean
  supported_languages: AppLanguage[]
}

export const DEFAULT_SITE_LANGUAGE_SETTINGS: SiteLanguageSettings = {
  default_language: 'zh',
  fallback_language: 'zh',
  auto_translate_enabled: false,
  visitor_switch_enabled: true,
  supported_languages: ['zh', 'en'],
}

export const LANGUAGE_COOKIE_KEY = 'site_lang'
export const LANGUAGE_LOCAL_KEY = 'site_lang_manual'

