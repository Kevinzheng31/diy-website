import type { Metadata } from 'next'
import './globals.css'
import Header from '@/components/Header'
import { CartProvider } from '@/store/cartStore'
import { AuthProvider } from '@/store/authStore'
import { OrderProvider } from '@/store/orderStore'
import { ToastProvider } from '@/components/Toast/ToastContext'

export const metadata: Metadata = {
  title: '电脑DIY平台 - 专业的电脑硬件选购与装机指南',
  description: '专业的电脑DIY平台，提供最新硬件产品、装机配置方案、产品评测和社区交流',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50">
        <AuthProvider>
          <OrderProvider>
            <CartProvider>
              <ToastProvider>
                <Header />
                {children}
              </ToastProvider>
            </CartProvider>
          </OrderProvider>
        </AuthProvider>
      </body>
    </html>
  )
}

