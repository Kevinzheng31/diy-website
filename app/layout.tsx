import type { Metadata } from 'next'
import './globals.css'
import ClientLayout from '@/components/ClientLayout'
import {
  BRAND_NAME,
  BRAND_FAVICON,
  BRAND_APPLE_TOUCH_SRC,
  BRAND_FAVICON_512,
} from '@/config/brand'

const siteTitle = 'PC&Peripherals'
const siteDescription = '专业的电脑硬件与周边选购与装机指南，提供最新硬件产品、装机配置方案与产品评测'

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
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50 overflow-x-hidden">
        <ClientLayout>
          {children}
        </ClientLayout>
      </body>
    </html>
  )
}

