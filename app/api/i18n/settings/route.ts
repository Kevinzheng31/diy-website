import { NextRequest, NextResponse } from 'next/server'
import { getSiteLanguageSettings } from '@/utils/i18n/language'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(_request: NextRequest) {
  try {
    const settings = await getSiteLanguageSettings()
    return NextResponse.json({ data: settings, error: null })
  } catch (error: any) {
    return NextResponse.json(
      {
        data: null,
        error: error?.message || 'Failed to load language settings',
      },
      { status: 500 }
    )
  }
}

