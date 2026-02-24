'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import type { Banner } from '@/types/homeContent'
import type { HomeSectionProps } from '@/types/homeModule'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

// 显式三态状态机
type BannerState = 'loading' | 'ready' | 'empty'

// 请求超时时间
const FETCH_TIMEOUT = 8000

interface HomeSectionHeroProps extends HomeSectionProps {}

/**
 * 首页 Hero 轮播模块
 * - 限制最大高度 max-h
 * - 文字采用 shadcn 风格（弱渐变、无厚描边）
 */
export default function HomeSectionHero({ enabled = true, className }: HomeSectionHeroProps) {
  const [banners, setBanners] = useState<Banner[]>([])
  const [state, setState] = useState<BannerState>('loading')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isHydrated, setIsHydrated] = useState(false)
  
  const isMountedRef = useRef(true)
  const abortControllerRef = useRef<AbortController | null>(null)

  // 如果模块被禁用，不渲染

  useEffect(() => {
    setIsHydrated(true)
  }, [])

  // 从 API 加载轮播数据
  useEffect(() => {
    if (!enabled) return
    isMountedRef.current = true

    async function loadBanners() {
      const abortController = new AbortController()
      abortControllerRef.current = abortController

      const timeoutId = setTimeout(() => {
        if (!abortController.signal.aborted) {
          abortController.abort()
        }
      }, FETCH_TIMEOUT)

      try {
        const response = await fetch('/api/home/banners', {
          cache: 'no-store',
          signal: abortController.signal
        })

        if (!isMountedRef.current) return

        let result
        try {
          result = await response.json()
        } catch {
          if (isMountedRef.current && isHydrated) {
            setBanners([])
            setState('empty')
          }
          return
        }

        if (result && Array.isArray(result.data)) {
          const loadedBanners = result.data || []
          
          if (isMountedRef.current) {
            if (loadedBanners.length > 0) {
              setBanners(loadedBanners)
              setState('ready')
              setCurrentIndex(0)
            } else {
              setBanners([])
              if (isHydrated) setState('empty')
            }
          }
        } else {
          if (isMountedRef.current && isHydrated) {
            setBanners([])
            setState('empty')
          }
        }
      } catch (error: unknown) {
        if (error instanceof Error && error.name === 'AbortError') {
          if (isMountedRef.current && isHydrated) {
            setBanners([])
            setState('empty')
          }
          return
        }
        if (isMountedRef.current && isHydrated) {
          setBanners([])
          setState('empty')
        }
      } finally {
        clearTimeout(timeoutId)
      }
    }

    loadBanners()

    return () => {
      isMountedRef.current = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [enabled, isHydrated])

  // 同步 currentIndex
  useEffect(() => {
    if (!enabled) return
    if (state === 'ready' && banners.length > 0) {
      const safeIndex = Math.max(0, Math.min(currentIndex, banners.length - 1))
      if (safeIndex !== currentIndex) {
        setCurrentIndex(safeIndex)
      }
    }
  }, [enabled, banners.length, state, currentIndex])

  // 自动轮播
  useEffect(() => {
    if (!enabled) return
    if (state !== 'ready' || isPaused || banners.length <= 1) return

    const timer = setInterval(() => {
      if (!isMountedRef.current) {
        clearInterval(timer)
        return
      }
      setCurrentIndex((prev) => (prev + 1) % banners.length)
    }, 5000)

    return () => clearInterval(timer)
  }, [enabled, isPaused, banners.length, state])

  const goToSlide = (index: number) => {
    if (state !== 'ready' || banners.length === 0) return
    setCurrentIndex(Math.max(0, Math.min(index, banners.length - 1)))
  }

  const goToPrevious = () => {
    if (state !== 'ready' || banners.length === 0) return
    setCurrentIndex((prev) => (prev === 0 ? banners.length - 1 : prev - 1))
  }

  const goToNext = () => {
    if (state !== 'ready' || banners.length === 0) return
    setCurrentIndex((prev) => (prev + 1) % banners.length)
  }

  if (!enabled) return null

  // 加载骨架屏
  if (state === 'loading' || !isHydrated) {
    return (
      <section className={`py-4 md:py-6 ${className || ''}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-[280px] md:h-[320px] w-full rounded-lg" />
        </div>
      </section>
    )
  }

  // 空状态：显示简洁的品牌占位
  if (state === 'empty' || (isHydrated && banners.length === 0)) {
    return (
      <section className={`py-4 md:py-6 ${className || ''}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Card className="h-[280px] md:h-[320px] flex items-center justify-center bg-muted/30">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground mb-2">欢迎来到 PC&Peripherals</h2>
              <p className="text-muted-foreground">发现优质硬件，打造专属配置</p>
            </div>
          </Card>
        </div>
      </section>
    )
  }

  return (
    <section className={`py-4 md:py-6 ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card 
          className="relative overflow-hidden"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* 轮播内容 - 限制最大高度 */}
          <div className="relative h-[280px] md:h-[320px] max-h-[320px]">
            {banners.map((banner, index) => (
              <div
                key={banner.id}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  index === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              >
                {/* 背景图片 */}
                <div 
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url(${banner.image_url})` }}
                >
                  {/* 渐变遮罩 - Dashboard 风格，更柔和 */}
                  <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/60 to-transparent" />
                </div>

                {/* 内容区域 - shadcn Dashboard Card 风格 */}
                <div className="relative z-10 h-full flex items-center">
                  <div className="w-full md:w-1/2 p-6 md:p-8">
                    {/* Badge - 简洁风格 */}
                    <Badge variant="secondary" className="mb-3 font-normal">
                      {banner.subtitle || '官方精选'}
                    </Badge>
                    
                    {/* 主标题 - 无厚描边 */}
                    <h1 className="text-2xl md:text-3xl font-semibold text-foreground mb-3 leading-tight">
                      {banner.title}
                    </h1>
                    
                    {/* 描述文字 */}
                    {banner.subtitle && (
                      <p className="text-muted-foreground text-sm md:text-base mb-4 line-clamp-2">
                        {banner.subtitle}
                      </p>
                    )}
                    
                    {/* CTA Button */}
                    {banner.link_url && (
                      <Button asChild size="default">
                        <Link href={banner.link_url}>
                          立即查看
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 左右箭头 */}
          {banners.length > 1 && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 bg-background/50 hover:bg-background/80 backdrop-blur-sm h-8 w-8"
                onClick={goToPrevious}
                aria-label="上一张"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 bg-background/50 hover:bg-background/80 backdrop-blur-sm h-8 w-8"
                onClick={goToNext}
                aria-label="下一张"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}

          {/* 指示器 */}
          {banners.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
              {banners.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`h-1.5 rounded-full transition-all ${
                    index === currentIndex 
                      ? 'w-5 bg-primary' 
                      : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                  }`}
                  aria-label={`切换到第 ${index + 1} 张`}
                />
              ))}
            </div>
          )}
        </Card>
      </div>
    </section>
  )
}
