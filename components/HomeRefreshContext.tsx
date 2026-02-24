'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

const REFRESH_DURATION_MS = 700

interface HomeRefreshContextValue {
  isRefreshing: boolean
  /** 点击 Logo 时调用：若在首页则刷新；若不在则先导航至首页再刷新，并给出可感知的 UI 反馈 */
  triggerHomeRefresh: () => void
}

const HomeRefreshContext = createContext<HomeRefreshContextValue | null>(null)

export function useHomeRefresh(): HomeRefreshContextValue {
  const ctx = useContext(HomeRefreshContext)
  if (!ctx) {
    throw new Error('useHomeRefresh must be used within HomeRefreshProvider')
  }
  return ctx
}

/** 顶部进度条：刷新时 0 → 90% → 100%，提供可感知的刷新反馈 */
function RefreshProgressBar({ isRefreshing }: { isRefreshing: boolean }) {
  const [width, setWidth] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isRefreshing) {
      setVisible(true)
      setWidth(0)
      const t1 = setTimeout(() => setWidth(90), 50)
      return () => clearTimeout(t1)
    }
    if (visible) {
      setWidth(100)
      const t2 = setTimeout(() => {
        setVisible(false)
        setWidth(0)
      }, 250)
      return () => clearTimeout(t2)
    }
  }, [isRefreshing, visible])

  if (!visible) return null

  return (
    <div
      className={cn(
        'fixed left-0 top-0 z-[100] h-0.5 bg-primary transition-[width] duration-200 ease-out'
      )}
      style={{ width: `${width}%` }}
      aria-hidden="true"
    />
  )
}

interface HomeRefreshProviderProps {
  children: ReactNode
}

/**
 * Logo 点击“真实刷新”逻辑封装：
 * - 当前在首页：router.refresh() + 显示进度条与首屏骨架
 * - 当前不在首页：先 router.push('/')，到达首页后 router.refresh() + 同上反馈
 * 不破坏登录态、不清空必要缓存；移动端与 SEO 不受影响。
 */
export function HomeRefreshProvider({ children }: HomeRefreshProviderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const shouldRefreshOnHomeRef = useRef(false)

  const triggerHomeRefresh = useCallback(() => {
    setIsRefreshing(true)
    if (pathname === '/') {
      router.refresh()
      const t = setTimeout(() => setIsRefreshing(false), REFRESH_DURATION_MS)
      return () => clearTimeout(t)
    }
    shouldRefreshOnHomeRef.current = true
    router.push('/')
  }, [pathname, router])

  useEffect(() => {
    if (pathname !== '/' || !shouldRefreshOnHomeRef.current) return
    router.refresh()
    shouldRefreshOnHomeRef.current = false
    const t = setTimeout(() => setIsRefreshing(false), REFRESH_DURATION_MS)
    return () => clearTimeout(t)
  }, [pathname, router])

  const value: HomeRefreshContextValue = {
    isRefreshing,
    triggerHomeRefresh,
  }

  return (
    <HomeRefreshContext.Provider value={value}>
      <RefreshProgressBar isRefreshing={isRefreshing} />
      {children}
    </HomeRefreshContext.Provider>
  )
}
