'use client'

import { Component, ReactNode } from 'react'
import Header from '@/components/Header'
import BrandLogo from '@/components/BrandLogo'
import { HomeRefreshProvider } from '@/components/HomeRefreshContext'
import { CartProvider } from '@/store/cartStore'
import { AuthProvider } from '@/store/authStore'
import { OrderProvider } from '@/store/orderStore'
import { ToastProvider } from '@/components/Toast/ToastContext'
import { LanguageProvider } from '@/components/i18n'

interface ClientLayoutProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

class ClientLayoutErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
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
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <BrandLogo variant="full" />
            </div>
            <h2 className="mb-4 text-2xl font-bold text-red-600">Application initialization failed</h2>
            <p className="mb-4 text-muted-foreground">{this.state.error?.message || 'Unknown error'}</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-full bg-primary px-5 py-2 text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Reload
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
        <LanguageProvider>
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
        </LanguageProvider>
      </AuthProvider>
    </ClientLayoutErrorBoundary>
  )
}
