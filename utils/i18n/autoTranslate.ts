import OpenAI from 'openai'
import { createServiceClient, getSiteLanguageSettings } from './language'

type AutoTranslationResult = {
  translatedText: string
  usedAutoTranslation: boolean
}

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null
  return new OpenAI({ apiKey })
}

export async function autoTranslateZhToEn(text: string): Promise<AutoTranslationResult> {
  const input = text.trim()
  if (!input) {
    return { translatedText: '', usedAutoTranslation: false }
  }

  const settings = await getSiteLanguageSettings()
  if (!settings.auto_translate_enabled) {
    return { translatedText: input, usedAutoTranslation: false }
  }

  const client = getOpenAIClient()
  if (!client) {
    return { translatedText: input, usedAutoTranslation: false }
  }

  try {
    const response = await client.responses.create({
      model: 'gpt-5.4-mini',
      input: `Translate e-commerce copy from Simplified Chinese to natural English. Keep brand names and model numbers unchanged. Return only translated text.\n\nChinese:\n${input}`,
      temperature: 0.2,
      max_output_tokens: 200,
    })

    const translated = response.output_text?.trim()
    if (!translated) {
      return { translatedText: input, usedAutoTranslation: false }
    }

    return { translatedText: translated, usedAutoTranslation: true }
  } catch (error) {
    console.error('[autoTranslateZhToEn] translation failed:', error)
    return { translatedText: input, usedAutoTranslation: false }
  }
}

export async function buildBilingualText(input: {
  zhText: string | null | undefined
  manualEnText?: string | null
}): Promise<{
  zhText: string | null
  enText: string | null
  enManual: boolean
}> {
  const zhText = (input.zhText || '').trim()
  const manualEnText = (input.manualEnText || '').trim()

  if (!zhText && !manualEnText) {
    return { zhText: null, enText: null, enManual: false }
  }

  if (manualEnText) {
    return { zhText: zhText || null, enText: manualEnText, enManual: true }
  }

  const translated = await autoTranslateZhToEn(zhText)

  return {
    zhText: zhText || null,
    enText: translated.translatedText || zhText || null,
    enManual: false,
  }
}

export async function loadAutoTranslateEnabled(): Promise<boolean> {
  const supabase = createServiceClient()
  if (!supabase) return false

  const { data } = await supabase
    .from('site_settings')
    .select('auto_translate_enabled')
    .eq('singleton', true)
    .maybeSingle()

  return Boolean(data?.auto_translate_enabled)
}

