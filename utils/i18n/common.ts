import { I18N_DICTIONARY } from './dictionaries'
import { SUPPORTED_LANGUAGES, type AppLanguage } from './types'

type TranslationMap = Partial<Record<AppLanguage, string>> | null | undefined

export function normalizeLanguage(value: unknown, fallback: AppLanguage = 'zh'): AppLanguage {
  if (typeof value !== 'string') return fallback
  const lower = value.toLowerCase().trim()
  if (SUPPORTED_LANGUAGES.includes(lower as AppLanguage)) {
    return lower as AppLanguage
  }
  return fallback
}

export function t(lang: AppLanguage, key: string, fallback?: string): string {
  return I18N_DICTIONARY[lang][key] || I18N_DICTIONARY.zh[key] || fallback || key
}

function safeText(value: unknown): string {
  if (typeof value !== 'string') return ''
  const next = value.trim()
  return next
}

function readNestedValue(source: Record<string, unknown>, path: string): unknown {
  if (!path.includes('.')) return source[path]
  return path.split('.').reduce<unknown>((acc, key) => {
    if (!acc || typeof acc !== 'object') return undefined
    return (acc as Record<string, unknown>)[key]
  }, source)
}

export function pickTranslation(
  translations: TranslationMap,
  language: AppLanguage,
  fallbackLanguage: AppLanguage = 'zh'
): string {
  if (!translations || typeof translations !== 'object') return ''
  const current = safeText(translations[language])
  if (current) return current
  const fallback = safeText(translations[fallbackLanguage])
  if (fallback) return fallback
  const zh = safeText(translations.zh)
  return zh
}

export function getLocalizedText(params: {
  language: AppLanguage
  fallbackLanguage?: AppLanguage
  value?: unknown
  valueZh?: unknown
  valueEn?: unknown
  translations?: TranslationMap
  defaultValue?: string
}): string {
  const { language, fallbackLanguage = 'zh', value, valueZh, valueEn, translations, defaultValue = '' } = params

  const fromTranslations = pickTranslation(translations, language, fallbackLanguage)
  if (fromTranslations) return fromTranslations

  const normalizedCurrent = language === 'en' ? safeText(valueEn) : safeText(valueZh)
  if (normalizedCurrent) return normalizedCurrent

  const normalizedFallback = fallbackLanguage === 'en' ? safeText(valueEn) : safeText(valueZh)
  if (normalizedFallback) return normalizedFallback

  const base = safeText(value)
  if (base) return base

  const anyEn = safeText(valueEn)
  if (anyEn) return anyEn

  const anyZh = safeText(valueZh)
  if (anyZh) return anyZh

  return defaultValue
}

export function resolveLocalizedField<T extends Record<string, unknown>>(
  row: T | null | undefined,
  field: string,
  language: AppLanguage,
  fallbackLanguage: AppLanguage = 'zh',
  defaultValue = ''
): string {
  if (!row || typeof row !== 'object') return defaultValue

  const baseValue = readNestedValue(row, field)
  const zhValue = readNestedValue(row, `${field}_zh`)
  const enValue = readNestedValue(row, `${field}_en`)
  const translations = readNestedValue(row, `translations.${field}`) as TranslationMap

  return getLocalizedText({
    language,
    fallbackLanguage,
    value: baseValue,
    valueZh: zhValue,
    valueEn: enValue,
    translations,
    defaultValue,
  })
}

export function pickLocalizedValue<T extends Record<string, unknown>>(
  row: T,
  baseField: string,
  language: AppLanguage,
  fallbackLanguage: AppLanguage = 'zh'
): string {
  return resolveLocalizedField(row, baseField, language, fallbackLanguage, '')
}

export function localizeRecord<T extends Record<string, unknown>>(
  row: T | null | undefined,
  fields: string[],
  language: AppLanguage,
  fallbackLanguage: AppLanguage = 'zh'
): T {
  const source = row && typeof row === 'object' ? row : ({} as T)
  const localized: Record<string, unknown> = { ...source }
  for (const field of fields) {
    localized[field] = resolveLocalizedField(source as Record<string, unknown>, field, language, fallbackLanguage, '')
  }
  return localized as T
}

export function withLanguageQuery(path: string, language: AppLanguage): string {
  if (!path) return path
  const hasQuery = path.includes('?')
  const separator = hasQuery ? '&' : '?'
  return `${path}${separator}lang=${language}`
}

