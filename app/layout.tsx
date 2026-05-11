import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import './globals.css'
import ClientLayout from '@/components/ClientLayout'
import {
  BRAND_NAME,
  BRAND_FAVICON,
  BRAND_APPLE_TOUCH_SRC,
  BRAND_FAVICON_512,
} from '@/config/brand'

const siteTitle = 'PC&Peripherals'
const siteDescription = 'PC DIY and peripherals e-commerce platform with build guides and curated deals.'

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  applicationName: BRAND_NAME,
  icons: {
    icon: BRAND_FAVICON,
    shortcut: BRAND_FAVICON,
    apple: BRAND_APPLE_TOUCH_SRC,
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: BRAND_NAME,
    title: siteTitle,
    description: siteDescription,
    images: [{ url: BRAND_FAVICON_512, width: 512, height: 512, alt: BRAND_NAME }],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: [BRAND_FAVICON_512],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const langCookie = cookies().get('site_lang')?.value
  const htmlLang = langCookie === 'en' ? 'en' : 'zh-CN'

  return (
    <html lang={htmlLang} suppressHydrationWarning>
      <body className="min-h-screen overflow-x-hidden page-enter">
        <ClientLayout>
          {children}
        </ClientLayout>
      </body>
    </html>
  )
}

