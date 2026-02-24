'use client'

import { Component, ReactNode } from 'react'
import Header from '@/components/Header'
import BrandLogo from '@/components/BrandLogo'
import { HomeRefreshProvider } from '@/components/HomeRefreshContext'
import { CartProvider } from '@/store/cartStore'
import { AuthProvider } from '@/store/authStore'
import { OrderProvider } from '@/store/orderStore'
import { ToastProvider } from '@/components/Toast/ToastContext'

interface ClientLayoutProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

// 【架构修复】使用 React 内置错误边界，防止 Provider 初始化失败导致整个应用崩溃
class ClientLayoutErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ClientLayout] Error caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <BrandLogo variant="full" />
            </div>
            <h2 className="text-2xl font-bold text-red-600 mb-4">应用初始化失败</h2>
            <p className="text-gray-600 mb-4">{this.state.error?.message || '未知错误'}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              重新加载
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default function ClientLayout({ children }: ClientLayoutProps) {
  return (
    <ClientLayoutErrorBoundary>
      <AuthProvider>
        <OrderProvider>
          <CartProvider>
            <ToastProvider>
              <HomeRefreshProvider>
                <Header />
                {children}
              </HomeRefreshProvider>
            </ToastProvider>
          </CartProvider>
        </OrderProvider>
      </AuthProvider>
    </ClientLayoutErrorBoundary>
  )
}

