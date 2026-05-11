'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { HomeSectionProps } from '@/types/homeModule'
import type { Banner } from '@/types/homeContent'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { withLanguageQuery } from '@/utils/i18n/common'

const BANNERS_FETCH_TIMEOUT = 8000
const CAROUSEL_INTERVAL_MS = 7000
const FADE_DURATION_MS = 700

interface HomeSectionBuildCenterHeroProps extends HomeSectionProps {
  isRefreshing?: boolean
}

interface SlideItem {
  id: string
  imageUrl: string
}

function isVideoAsset(url: string): boolean {
  const normalized = url.split('?')[0].toLowerCase()
  return normalized.endsWith('.mp4') || normalized.endsWith('.webm') || normalized.endsWith('.ogg')
}

function SlideBackground({ slide }: { slide: SlideItem }) {
  if (isVideoAsset(slide.imageUrl)) {
    return (
      <video className="absolute inset-0 h-full w-full object-cover" src={slide.imageUrl} autoPlay loop muted playsInline />
    )
  }

  return (
    <div
      className="absolute inset-0 bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${slide.imageUrl})` }}
    />
  )
}

export default function HomeSectionBuildCenterHero({
  enabled = true,
  className,
  isRefreshing = false,
}: HomeSectionBuildCenterHeroProps) {
  const { language, t } = useI18n()
  const [banners, setBanners] = useState<Banner[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [mounted, setMounted] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const heroCopy = useMemo(
    () => ({
      label: t('home.hero.label', 'SMART BUILD'),
      title: t('home.hero.title', '智能装机'),
      tagline: t('home.hero.tagline', '一键选配，根据需求推荐配置，新手也能快速上手'),
      primaryCta: t('home.hero.primaryCta', '开始装机'),
      primaryHref: '/ai-build',
      secondaryCta: t('home.hero.secondaryCta', '查看示例配置'),
      secondaryHref: '/build-center/recommended',
      fallbackTitle: t('home.hero.fallbackTitle', '欢迎来到 PC&Peripherals'),
      fallbackSubtitle: t('home.hero.fallbackSubtitle', '发现优质硬件，打造专属配置'),
    }),
    [t]
  )

  useEffect(() => {
    if (!enabled) return
    abortRef.current = new AbortController()
    const timeoutId = setTimeout(() => {
      if (abortRef.current && !abortRef.current.signal.aborted) {
        abortRef.current.abort()
      }
    }, BANNERS_FETCH_TIMEOUT)

    fetch(withLanguageQuery('/api/home/banners', language), { cache: 'no-store', signal: abortRef.current.signal })
      .then((res) => res.json())
      .then((result: { data?: Banner[] }) => {
        const list = Array.isArray(result?.data) ? result.data : []
        setBanners(list)
      })
      .catch(() => {
        setBanners([])
      })
      .finally(() => {
        clearTimeout(timeoutId)
      })

    return () => {
      clearTimeout(timeoutId)
      if (abortRef.current) {
        abortRef.current.abort()
      }
    }
  }, [enabled, language])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setMounted(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const slides: SlideItem[] = useMemo(
    () =>
      banners
        .filter((banner) => !!banner?.id && !!banner?.image_url)
        .map((banner) => ({
          id: banner.id,
          imageUrl: banner.image_url,
        })),
    [banners]
  )

  const advance = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % Math.max(1, slides.length))
  }, [slides.length])

  useEffect(() => {
    if (isRefreshing || isPaused || slides.length <= 1) return
    const intervalId = setInterval(advance, CAROUSEL_INTERVAL_MS)
    return () => clearInterval(intervalId)
  }, [advance, isPaused, isRefreshing, slides.length])

  useEffect(() => {
    if (currentIndex > slides.length - 1) {
      setCurrentIndex(0)
    }
  }, [currentIndex, slides.length])

  if (!enabled) return null

  const renderHeroContent = (textClass = 'text-white') => (
    <div className="relative z-10 flex h-full items-center">
      <div className="max-w-[520px] px-6 py-10 md:px-10 lg:px-14">
        <p className={cn('mb-3 text-xs font-semibold uppercase tracking-[0.18em] sm:text-sm', textClass === 'text-white' ? 'text-white/75' : 'text-slate-500')}>
          {heroCopy.label}
        </p>
        <h1
          className={cn(
            'mb-4 text-3xl font-bold leading-tight sm:text-4xl lg:text-6xl',
            textClass,
            'transition-all duration-500 ease-out',
            mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
        >
          {heroCopy.title}
        </h1>
        <p className={cn('mb-7 text-sm sm:text-base lg:text-xl', textClass === 'text-white' ? 'text-zinc-100/90' : 'text-slate-600')}>
          {heroCopy.tagline}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="min-h-11">
            <Link href={heroCopy.primaryHref}>{heroCopy.primaryCta}</Link>
          </Button>
          <Button
            asChild
            variant={textClass === 'text-white' ? 'outline' : 'secondary'}
            size="lg"
            className={cn(
              'min-h-11',
              textClass === 'text-white' && 'border-white/60 bg-black/25 text-white hover:bg-black/45 hover:text-white'
            )}
          >
            <Link href={heroCopy.secondaryHref}>{heroCopy.secondaryCta}</Link>
          </Button>
        </div>
      </div>
    </div>
  )

  if (isRefreshing) {
    return (
      <section className={cn('w-full bg-transparent py-4 sm:py-6 lg:py-8', className)} aria-hidden>
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="min-h-[320px] animate-pulse rounded-3xl bg-zinc-300/50 md:min-h-[420px] lg:min-h-[500px]" />
        </div>
      </section>
    )
  }

  if (slides.length === 0) {
    return (
      <section className={cn('w-full bg-transparent py-4 sm:py-6 lg:py-8', className)}>
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="relative min-h-[320px] overflow-hidden rounded-[2rem] border border-white/70 bg-gradient-to-br from-slate-50 via-white to-blue-50 shadow-[0_20px_50px_rgba(15,23,42,0.12)] md:min-h-[420px] lg:min-h-[500px]">
            <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-blue-100/70 blur-3xl" aria-hidden />
            <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-indigo-100/70 blur-3xl" aria-hidden />
            {renderHeroContent('text-slate-900')}
            <div className="absolute bottom-8 left-6 md:left-10 lg:left-14">
              <p className="text-sm text-slate-600">{heroCopy.fallbackTitle}</p>
              <p className="text-xs text-slate-500">{heroCopy.fallbackSubtitle}</p>
            </div>
          </div>
        </div>
      </section>
    )
  }

  const goTo = (index: number) => setCurrentIndex(index)
  const goPrev = () => setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1))
  const goNext = () => setCurrentIndex((prev) => (prev + 1) % slides.length)

  return (
      <section className={cn('w-full bg-transparent py-4 sm:py-6 lg:py-8', className)}>
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div
          className="relative min-h-[320px] overflow-hidden rounded-[2rem] border border-white/70 shadow-[0_20px_55px_rgba(15,23,42,0.18)] md:min-h-[420px] lg:min-h-[500px]"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          aria-label={t('home.hero.carouselAria', '首页主视觉轮播')}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              className={cn('absolute inset-0 transition-opacity ease-out', index === currentIndex ? 'z-10 opacity-100' : 'z-0 opacity-0')}
              style={{ transitionDuration: `${FADE_DURATION_MS}ms` }}
            >
              <SlideBackground slide={slide} />
            </div>
          ))}

          <div className="absolute inset-0 z-[11] bg-gradient-to-r from-slate-950/62 via-slate-900/30 to-slate-900/6" />
          <div className="absolute inset-0 z-[11] bg-gradient-to-t from-black/22 via-transparent to-transparent" />

          <div className="relative z-20 h-full grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-7 h-full">{renderHeroContent('text-white')}</div>
            <div className="hidden md:block md:col-span-5" />
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                className="absolute left-3 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/35 bg-white/18 p-2 text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/32 focus:outline-none focus:ring-2 focus:ring-white/70 md:left-4"
                aria-label={t('common.prev', '上一张')}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                className="absolute right-3 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/35 bg-white/18 p-2 text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/32 focus:outline-none focus:ring-2 focus:ring-white/70 md:right-4"
                aria-label={t('common.next', '下一张')}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goTo(index)}
                    className={cn('h-2 rounded-full transition-all duration-300', index === currentIndex ? 'w-7 bg-white' : 'w-2 bg-white/55 hover:bg-white/80')}
                    aria-label={t('home.hero.slideAria', `切换到第 ${index + 1} 张`)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
