'use client'

import { createContext, useContext, useState, useCallback, ReactNode, useRef, useEffect } from 'react'
import Toast from './Toast'
import { setWishlistToastContext } from '@/hooks/useWishlist'

interface ToastMessage {
  message: string
  type?: 'success' | 'info' | 'error'
}

interface ToastContextType {
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    // 清除之前的定时器
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }

    // 设置新的 toast（覆盖旧消息）
    setToast({ message, type })
    setIsVisible(true)

    // 2秒后淡出
    timeoutRef.current = setTimeout(() => {
      setIsVisible(false)
      // 淡出动画完成后移除 toast
      setTimeout(() => {
        setToast(null)
      }, 300) // 等待淡出动画完成
    }, 2000)
  }, [])

  // 清理定时器
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  // 将 toast 上下文传递给 useWishlist hook
  useEffect(() => {
    setWishlistToastContext({ showToast })
  }, [showToast])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast 容器 - 屏幕居中 */}
      {toast && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <Toast
            message={toast.message}
            type={toast.type}
            isVisible={isVisible}
          />
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}

