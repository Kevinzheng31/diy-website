'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useAuth } from '@/store/authStore'
import { t as translate, normalizeLanguage } from '@/utils/i18n/common'
import {
  DEFAULT_SITE_LANGUAGE_SETTINGS,
  LANGUAGE_COOKIE_KEY,
  LANGUAGE_LOCAL_KEY,
  type AppLanguage,
  type SiteLanguageSettings,
} from '@/utils/i18n/types'

type I18nContextValue = {
  language: AppLanguage
  settings: SiteLanguageSettings
  ready: boolean
  setLanguage: (lang: AppLanguage) => Promise<void>
  t: (key: string, fallback?: string) => string
}

const FALLBACK_I18N_CONTEXT: I18nContextValue = {
  language: 'zh',
  settings: DEFAULT_SITE_LANGUAGE_SETTINGS,
  ready: true,
  setLanguage: async () => undefined,
  t: (key: string, fallback?: string) => translate('zh', key, fallback),
}

const I18nContext = createContext<I18nContextValue>(FALLBACK_I18N_CONTEXT)

function writeLanguageCookie(lang: AppLanguage) {
  document.cookie = `${LANGUAGE_COOKIE_KEY}=${lang}; path=/; max-age=${60 * 60 * 24 * 365}`
}

async function getProfilePreferredLanguage(userId: string): Promise<AppLanguage | null> {
  const { data } = await supabase
    .from('profiles')
    .select('preferred_language')
    .eq('id', userId)
    .maybeSingle()

  if (!data?.preferred_language) return null
  return normalizeLanguage(data.preferred_language, 'zh')
}

async function saveProfilePreferredLanguage(userId: string, lang: AppLanguage) {
  await supabase
    .from('profiles')
    .update({ preferred_language: lang })
    .eq('id', userId)
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { currentUser, isHydrated } = useAuth()
  const [ready, setReady] = useState(false)
  const [language, setLanguageState] = useState<AppLanguage>('zh')
  const [settings, setSettings] = useState<SiteLanguageSettings>(DEFAULT_SITE_LANGUAGE_SETTINGS)

  useEffect(() => {
    let mounted = true

    const bootstrap = async () => {
      try {
        const settingsResponse = await fetch('/api/i18n/settings', { cache: 'no-store' })
        const settingsPayload = await settingsResponse.json()
        const nextSettings = settingsPayload?.data || DEFAULT_SITE_LANGUAGE_SETTINGS

        if (!mounted) return
        setSettings(nextSettings)

        const manualLang = localStorage.getItem(LANGUAGE_LOCAL_KEY)
        if (manualLang) {
          const normalized = normalizeLanguage(manualLang, nextSettings.default_language)
          setLanguageState(normalized)
          writeLanguageCookie(normalized)
          return
        }

        let profileLang: AppLanguage | null = null
        if (currentUser?.id) {
          profileLang = await getProfilePreferredLanguage(currentUser.id)
        }

        const resolved = profileLang || nextSettings.default_language || 'zh'
        setLanguageState(normalizeLanguage(resolved, 'zh'))
        writeLanguageCookie(normalizeLanguage(resolved, 'zh'))
      } catch (error) {
        console.error('[LanguageProvider] bootstrap failed:', error)
      } finally {
        if (mounted) setReady(true)
      }
    }

    if (isHydrated) {
      bootstrap()
    }

    return () => {
      mounted = false
    }
  }, [currentUser?.id, isHydrated])

  useEffect(() => {
    document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN'
  }, [language])

  const setLanguage = useCallback(async (nextLanguage: AppLanguage) => {
    const normalized = normalizeLanguage(nextLanguage, settings.fallback_language)

    setLanguageState(normalized)
    localStorage.setItem(LANGUAGE_LOCAL_KEY, normalized)
    writeLanguageCookie(normalized)

    if (currentUser?.id) {
      await saveProfilePreferredLanguage(currentUser.id, normalized)
    }
  }, [currentUser?.id, settings.fallback_language])

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      settings,
      ready,
      setLanguage,
      t: (key: string, fallback?: string) => translate(language, key, fallback),
    }),
    [language, ready, setLanguage, settings]
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}

