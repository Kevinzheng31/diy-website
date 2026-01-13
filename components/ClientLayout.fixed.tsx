'use client'

import { Suspense } from 'react'
import Header from '@/components/Header'
import { CartProvider } from '@/store/cartStore'
import { AuthProvider } from '@/store/authStore'
import { OrderProvider } from '@/store/orderStore'
import { ToastProvider } from '@/components/Toast/ToastContext'

interface ClientLayoutProps {
  children: React.ReactNode
}

// 【架构修复】使用 Suspense 边界包裹 Providers，防止 hydration 阻塞
// 确保即使 Providers 还在初始化，页面也能正常渲染
export default function ClientLayout({ children }: ClientLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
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
    </Suspense>
  )
}

