'use client'

import { Globe } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useI18n } from './LanguageProvider'
import type { AppLanguage } from '@/utils/i18n/types'

export default function LanguageSwitcher() {
  const { language, settings, setLanguage, t } = useI18n()

  if (!settings.visitor_switch_enabled) {
    return null
  }

  return (
    <div className="flex items-center gap-1">
      <Globe className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      <Select value={language} onValueChange={(value) => setLanguage(value as AppLanguage)}>
        <SelectTrigger className="h-8 w-[108px] text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="zh">{t('language.zh')}</SelectItem>
          <SelectItem value="en">{t('language.en')}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

