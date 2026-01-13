'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import type { Banner } from '@/types/homeContent'
import HeroBannerSkeleton from './HeroBannerSkeleton'
import HeroBannerFallback from './HeroBannerFallback'

// 显式三态状态机（按用户要求）
type BannerState = 'loading' | 'ready' | 'empty'

// 请求超时时间（毫秒）
const FETCH_TIMEOUT = 8000 // 8秒（比 API 的 5秒稍长，确保不会过早超时）

export default function HeroBanner() {
  const [banners, setBanners] = useState<Banner[]>([])
  const [state, setState] = useState<BannerState>('loading')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  
  // 【关键修复】追踪客户端 hydration 状态，防止 SSR/hydration 阶段的闪屏
  const [isHydrated, setIsHydrated] = useState(false)
  
  // 使用 ref 追踪组件是否已卸载，避免内存泄漏
  const isMountedRef = useRef(true)
  const abortControllerRef = useRef<AbortController | null>(null)

  // 【关键修复】标记客户端 hydration 完成（防止 SSR 阶段渲染文案）
  useEffect(() => {
    setIsHydrated(true)
  }, [])

  // 从 API 加载轮播数据（带超时和错误处理）
  useEffect(() => {
    // 标记组件已挂载
    isMountedRef.current = true

    async function loadBanners() {
      // 创建 AbortController 用于取消请求
      const abortController = new AbortController()
      abortControllerRef.current = abortController

      // 创建超时 Promise
      const timeoutId = setTimeout(() => {
        if (!abortController.signal.aborted) {
          abortController.abort()
          console.warn('[HeroBanner] 请求超时，切换到 fallback')
        }
      }, FETCH_TIMEOUT)

      try {
        // 发起请求（带 AbortSignal）
        const response = await fetch('/api/home/banners', {
          cache: 'no-store',
          signal: abortController.signal
        })

        // 检查组件是否已卸载
        if (!isMountedRef.current) {
          return
        }

        // 解析响应
        let result
        try {
          result = await response.json()
        } catch (jsonError) {
          console.warn('[HeroBanner] JSON 解析失败:', jsonError)
          // JSON 解析失败，切换到 empty 状态（但只有在 hydration 完成后）
          if (isMountedRef.current) {
            setBanners([])
            // 【关键修复】只有在客户端 hydration 完成后才切换到 empty
            if (isHydrated) {
              setState('empty')
            }
          }
          return
        }

        // 检查响应数据（API 保证永远返回 { data: [], error: null }）
        if (result && Array.isArray(result.data)) {
          const loadedBanners = result.data || []
          
          if (isMountedRef.current) {
            if (loadedBanners.length > 0) {
              // 有数据：ready 状态（按用户要求，改为 'ready'）
              setBanners(loadedBanners)
              setState('ready')
              // 重置 currentIndex，确保不超过数组长度
              setCurrentIndex(0)
            } else {
              // 数据为空：empty 状态（但只有在 hydration 完成后才显示 fallback）
              setBanners([])
              // 【关键修复】只有在客户端 hydration 完成后才切换到 empty，防止闪屏
              if (isHydrated) {
                setState('empty')
              }
              // 如果未 hydration，保持在 loading 状态，继续显示 Skeleton
            }
          }
        } else {
          // 数据格式错误：切换到 empty 状态（但只有在 hydration 完成后）
          console.warn('[HeroBanner] API 返回数据格式错误:', result)
          if (isMountedRef.current) {
            setBanners([])
            // 【关键修复】只有在客户端 hydration 完成后才切换到 empty
            if (isHydrated) {
              setState('empty')
            }
          }
        }
      } catch (error: unknown) {
        // 检查是否是 AbortError（超时或被取消）
        if (error instanceof Error && error.name === 'AbortError') {
          console.warn('[HeroBanner] 请求被取消（超时或组件卸载）')
          // 超时或被取消：切换到 empty 状态（但只有在 hydration 完成后）
          if (isMountedRef.current) {
            setBanners([])
            // 【关键修复】只有在客户端 hydration 完成后才切换到 empty
            if (isHydrated) {
              setState('empty')
            }
          }
          return
        }

        // 其他错误：切换到 empty 状态（但只有在 hydration 完成后）
        console.warn('[HeroBanner] 加载轮播失败:', error)
        if (isMountedRef.current) {
          setBanners([])
          // 【关键修复】只有在客户端 hydration 完成后才切换到 empty
          if (isHydrated) {
            setState('empty')
          }
        }
      } finally {
        // 清除超时定时器
        clearTimeout(timeoutId)
      }
    }

    loadBanners()

    // 清理函数：组件卸载时取消请求并标记为已卸载
    return () => {
      isMountedRef.current = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [isHydrated]) // 依赖 isHydrated，确保在 hydration 完成后才处理状态切换

  // 确保 currentIndex 在 banners 数组变化时同步更新（防止索引越界）
  useEffect(() => {
    if (state === 'ready' && banners.length > 0) {
      const safeIndex = Math.max(0, Math.min(currentIndex, banners.length - 1))
      if (safeIndex !== currentIndex) {
        setCurrentIndex(safeIndex)
      }
    }
  }, [banners.length, state, currentIndex]) // 当 banners 数组长度变化时，同步 currentIndex

  // 自动轮播（带安全检查）
  useEffect(() => {
    // 只有 ready 状态且有多个 banner 时才启用自动轮播
    if (state !== 'ready' || isPaused || banners.length <= 1) {
      return
    }

    const timer = setInterval(() => {
      // 再次检查组件是否已卸载（防御性编程）
      if (!isMountedRef.current) {
        clearInterval(timer)
        return
      }

      setCurrentIndex((prevIndex) => {
        // 确保 prevIndex 在有效范围内
        const safePrevIndex = Math.max(0, Math.min(prevIndex, banners.length - 1))
        return (safePrevIndex + 1) % banners.length
      })
    }, 5000) // 5秒切换一次

    return () => clearInterval(timer)
  }, [isPaused, banners.length, state]) // 移除 currentIndex 依赖，避免循环更新

  // 切换到指定索引（带安全检查）
  const goToSlide = (index: number) => {
    if (state !== 'ready' || banners.length === 0) return
    const safeIndex = Math.max(0, Math.min(index, banners.length - 1))
    setCurrentIndex(safeIndex)
  }

  // 上一张（带安全检查）
  const goToPrevious = () => {
    if (state !== 'ready' || banners.length === 0) return
    setCurrentIndex((prevIndex) => {
      const safePrevIndex = Math.max(0, Math.min(prevIndex, banners.length - 1))
      return safePrevIndex === 0 ? banners.length - 1 : safePrevIndex - 1
    })
  }

  // 下一张（带安全检查）
  const goToNext = () => {
    if (state !== 'ready' || banners.length === 0) return
    setCurrentIndex((prevIndex) => {
      const safePrevIndex = Math.max(0, Math.min(prevIndex, banners.length - 1))
      return (safePrevIndex + 1) % banners.length
    })
  }

  // 【关键修复】三态渲染逻辑：
  // 1. loading 状态：始终显示 Skeleton（包括 hydration 阶段）
  // 2. empty 状态：只有在 hydration 完成后才显示 Fallback（防止闪屏）
  // 3. ready 状态：显示真实内容

  // 状态 1：loading（初始状态或未 hydration）
  if (state === 'loading' || !isHydrated) {
    return <HeroBannerSkeleton />
  }

  // 状态 2：empty（只有在 hydration 完成后才显示 fallback）
  // 【关键修复】确保 hydration 完成后再显示 fallback，避免 SSR 阶段的闪屏
  if (state === 'empty' || (isHydrated && banners.length === 0)) {
    return <HeroBannerFallback />
  }

  // 状态 3：ready（显示真实轮播内容）

  return (
    <div 
      className="relative w-full overflow-hidden h-[50vh] md:h-[70vh] min-h-[480px] max-h-[720px]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* 轮播图片容器 */}
      <div className="relative w-full h-full">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentIndex ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {/* 背景图片 */}
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${banner.image_url})` }}
            >
              {/* 渐变遮罩 */}
              <div 
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(to right, rgba(0,0,0,0.55), rgba(0,0,0,0.15))'
                }}
              />
            </div>

            {/* 内容区域 */}
            <div className="relative z-10 h-full flex items-center">
              <div className="w-full h-full flex items-center md:justify-start justify-center">
                {/* 移动端：使用 px-4（左右各 16px），文案居中 */}
                <div className="md:hidden w-full max-w-[480px] mx-auto px-4 text-center">
                  <h2 
                    className="font-bold text-white mb-4"
                    style={{
                      fontSize: 'clamp(36px, 4vw, 48px)',
                      fontWeight: 700
                    }}
                  >
                    {banner.title}
                  </h2>
                  {banner.subtitle && (
                    <p 
                      className="text-gray-200 mb-8"
                      style={{
                        fontSize: 'clamp(16px, 1.8vw, 18px)',
                        opacity: 0.85
                      }}
                    >
                      {banner.subtitle}
                    </p>
                  )}
                  {banner.link_url && (
                    <Link
                      href={banner.link_url}
                      className="inline-block px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl"
                    >
                      立即查看
                    </Link>
                  )}
                </div>
                {/* 桌面端：使用左侧 padding（clamp(24px, 6vw, 96px)），文案左对齐 */}
                <div 
                  className="hidden md:block max-w-[480px] text-left"
                  style={{
                    paddingLeft: 'clamp(24px, 6vw, 96px)'
                  }}
                >
                  <h2 
                    className="font-bold text-white mb-4"
                    style={{
                      fontSize: 'clamp(36px, 4vw, 48px)',
                      fontWeight: 700
                    }}
                  >
                    {banner.title}
                  </h2>
                  {banner.subtitle && (
                    <p 
                      className="text-gray-200 mb-8"
                      style={{
                        fontSize: 'clamp(16px, 1.8vw, 18px)',
                        opacity: 0.85
                      }}
                    >
                      {banner.subtitle}
                    </p>
                  )}
                  {banner.link_url && (
                    <Link
                      href={banner.link_url}
                      className="inline-block px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl"
                    >
                      立即查看
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 左右箭头（仅在有多个 banner 时显示） */}
      {banners.length > 1 && (
        <>
          <button
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-all backdrop-blur-sm"
            aria-label="上一张"
          >
            <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-all backdrop-blur-sm"
            aria-label="下一张"
          >
            <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* 指示器（仅在有多个 banner 时显示） */}
      {banners.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex space-x-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`h-2 rounded-full transition-all ${
                index === currentIndex 
                  ? 'w-8 bg-white' 
                  : 'w-2 bg-white/50 hover:bg-white/75'
              }`}
              aria-label={`切换到第 ${index + 1} 张`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
