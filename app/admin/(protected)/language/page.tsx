'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { useI18n } from '@/components/i18n'

type AdminLanguageSettings = {
  default_language: 'zh' | 'en'
  allow_user_language_switch: boolean
}

const DEFAULT_SETTINGS: AdminLanguageSettings = {
  default_language: 'zh',
  allow_user_language_switch: true,
}

export default function AdminLanguagePage() {
  const { t } = useI18n()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [settings, setSettings] = useState<AdminLanguageSettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.access_token) {
          throw new Error('Please login as admin')
        }

        const response = await fetch('/api/admin/language-settings', {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })

        const result = await response.json()
        if (!response.ok || !result?.data) {
          throw new Error(result?.error || 'Failed to load settings')
        }

        setSettings(result.data)
      } catch (err: any) {
        setError(err?.message || 'Failed to load settings')
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [])

  const saveSettings = async () => {
    try {
      setSaving(true)
      setError(null)
      setMessage(null)

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.access_token) {
        throw new Error('Please login as admin')
      }

      const response = await fetch('/api/admin/language-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(settings),
      })

      const result = await response.json()
      if (!response.ok || !result?.data) {
        throw new Error(result?.error || 'Failed to save settings')
      }

      setSettings(result.data)
      setMessage(t('language.saved'))
    } catch (err: any) {
      setError(err?.message || 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen surface-variant flex items-center justify-center">
        <p className="text-secondary">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-primary">{t('language.management')}</h1>
            <p className="text-sm text-muted-foreground mt-2">Simple language controls for current stage</p>
          </div>
          <Link href="/admin" className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700">
            Back
          </Link>
        </div>

        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</div>}
        {message && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-700">{message}</div>}

        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium mb-2">{t('language.default')}</label>
            <select
              className="w-full rounded-lg border px-3 py-2"
              value={settings.default_language}
              onChange={(e) => setSettings((prev) => ({ ...prev, default_language: e.target.value as 'zh' | 'en' }))}
            >
              <option value="zh">中文 (zh)</option>
              <option value="en">English (en)</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.allow_user_language_switch}
                onChange={(e) => setSettings((prev) => ({ ...prev, allow_user_language_switch: e.target.checked }))}
              />
              <span className="text-sm">{t('language.visitorSwitch')}</span>
            </label>
          </div>

          <button
            className="px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
            onClick={saveSettings}
            disabled={saving}
          >
            {saving ? t('language.saving') : t('language.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

