'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import type { HomeSectionProps } from '@/types/homeModule'
import type { Banner } from '@/types/homeContent'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const BANNERS_FETCH_TIMEOUT = 8000

/** 轮播间隔（毫秒），节奏偏慢 */
const CAROUSEL_INTERVAL_MS = 7000
/** 背景切换淡入淡出时长 */
const FADE_DURATION_MS = 1200

/** Hero 文案（固定，不随轮播变化） */
const HERO_COPY = {
  label: 'SMART BUILD',
  title: '智能装机',
  tagline: '一键选配，根据需求推荐配置，新手友好',
  primaryCta: '开始装机',
  primaryHref: '/ai-build',
  secondaryCta: '查看示例配置',
  secondaryHref: '/build-center/recommended',
}

interface HomeSectionBuildCenterHeroProps extends HomeSectionProps {
  isRefreshing?: boolean
}

// ---------------------------------------------------------------------------
// 以下抽象 Slide 组件已不再渲染，仅保留供参考；Hero 背景现使用 banners API 真实图片
// ---------------------------------------------------------------------------

/** [已停用] 抽象 PC 机箱轮廓（原 Slide 3） */
function PCSilhouetteRGB({ className }: { className?: string }) {
  return (
    <div className={cn('pointer-events-none select-none absolute', className)} aria-hidden>
      {/* 外层 glow：主色 + 辅色，强度明显高于原实现，保证被压后仍可见 */}
      <div
        className="absolute inset-0 rounded-xl opacity-90"
        style={{
          filter: 'drop-shadow(0 0 48px rgba(139,92,246,0.5)) drop-shadow(0 0 80px rgba(59,130,246,0.28))',
        }}
      >
        <div
          className={cn(
            'w-full max-w-[320px] xl:max-w-[400px] aspect-[3/5] rounded-xl',
            'bg-gradient-to-b from-zinc-700/90 to-zinc-800/95',
            'border border-zinc-500/50',
            'shadow-[0_0_60px_rgba(139,92,246,0.35),0_0_100px_rgba(59,130,246,0.2),inset_0_0_40px_rgba(255,255,255,0.04)]'
          )}
        >
          <div className="absolute inset-x-[12%] top-[20%] h-[2px] rounded-full bg-zinc-400/50" />
          <div className="absolute inset-x-[12%] top-[30%] h-[2px] rounded-full bg-zinc-400/40" />
          <div className="absolute inset-x-[12%] top-[40%] h-[2px] rounded-full bg-zinc-400/30" />
          <div
            className="absolute left-[12%] top-[48%] w-[6px] h-[18%] rounded-full opacity-70"
            style={{
              background: 'linear-gradient(to bottom, transparent, rgba(139,92,246,0.6), rgba(59,130,246,0.5), transparent)',
            }}
          />
          <div className="absolute bottom-[10%] left-[18%] right-[18%] h-1 rounded bg-zinc-500/60" />
        </div>
      </div>
    </div>
  )
}

/** [已停用] Slide 1：抽象科技感 */
function Slide1AbstractTech() {
  return (
    <div className="absolute inset-0" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(145deg, #0a0a0a 0%, #18181b 45%, #0f0f10 100%)',
        }}
      />
      <div
        className="absolute bottom-0 right-0 w-[70%] h-[60%] opacity-25"
        style={{
          background: 'radial-gradient(ellipse 70% 70% at 75% 80%, rgba(59, 130, 246, 0.2), transparent 55%)',
        }}
      />
      <div
        className="absolute top-1/3 right-1/4 w-px h-1/3 opacity-[0.06]"
        style={{ background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.5), transparent)' }}
      />
      <div
        className="absolute top-1/2 right-[30%] w-px h-1/4 opacity-[0.04]"
        style={{ background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.4), transparent)' }}
      />
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 30h60M30 0v60' stroke='%23fff' stroke-width='0.5' fill='none'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  )
}

/** [已停用] Slide 2：品牌背书 ROG 风格 */
function Slide2BrandPerf() {
  return (
    <div className="absolute inset-0" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(160deg, #0c0a0a 0%, #1a0a0a 25%, #0f0f10 60%, #0a0a0a 100%)',
        }}
      />
      {/* 高亮核心：中右区域 240~320px radial glow，红/紫，opacity ≥0.25，明显强于背景 */}
      <div
        className="absolute top-1/2 right-[15%] w-[320px] h-[320px] -translate-y-1/2 pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(220,38,38,0.38) 0%, rgba(139,92,246,0.28) 35%, transparent 65%)',
          filter: 'blur(10px)',
        }}
      />
      <div
        className="absolute top-1/2 right-[12%] w-[260px] h-[260px] -translate-y-1/2 pointer-events-none opacity-90"
        style={{
          background: 'radial-gradient(circle, rgba(220,38,38,0.3) 0%, transparent 60%)',
          filter: 'blur(8px)',
        }}
      />
      {/* 角向线条（ROG 风格抽象），提高可见度 */}
      <div className="absolute top-0 right-0 w-[40%] h-full opacity-[0.14]">
        <div
          className="absolute top-20 right-20 w-[200px] h-px"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6))' }}
        />
        <div
          className="absolute top-24 right-20 w-px h-[120px]"
          style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.5), transparent)' }}
        />
        <div
          className="absolute top-40 right-32 w-[150px] h-px rotate-[-15deg]"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35))' }}
        />
      </div>
      {/* Logo 文字：提高至可识别，仍弱于文案区 */}
      <div
        className="absolute bottom-[15%] right-[8%] text-[11px] font-bold tracking-[0.3em] text-white uppercase opacity-[0.18]"
      >
        Republic of Gamers
      </div>
    </div>
  )
}

/** [已停用] Slide 3：成品整机 / 结果想象 */
function Slide3Result() {
  return (
    <div className="absolute inset-0" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(150deg, #0a0a0f 0%, #12121a 40%, #0d0a14 100%)',
        }}
      />
      <div
        className="absolute top-1/2 right-0 w-[55%] h-[80%] -translate-y-1/2 opacity-30"
        style={{
          background: 'radial-gradient(ellipse 70% 80% at 75% 50%, rgba(139, 92, 246, 0.15), rgba(59, 130, 246, 0.08), transparent 65%)',
        }}
      />
      <PCSilhouetteRGB className="bottom-[10%] right-[10%] w-[280px] xl:w-[360px] xl:right-[15%]" />
    </div>
  )
}

/** 轮播背景用：单张 slide 仅需 image_url（来自 banners API 或占位） */
interface ImageSlideItem {
  image_url: string
  id?: string
}

interface CarouselBackgroundProps {
  slides: ImageSlideItem[]
  currentIndex: number
  fadeDurationMs: number
}

/**
 * CarouselBackground：使用原有轮播图片铺满 Hero，每张 slide = 一张完整图片
 * 图片铺满区域、object-fit: cover，不允许纯色/渐变替代
 */
function CarouselBackground({ slides, currentIndex, fadeDurationMs }: CarouselBackgroundProps) {
  const transitionStyle = { transitionDuration: `${fadeDurationMs}ms` }
  if (!slides.length) return null
  const safeIndex = Math.max(0, Math.min(currentIndex, slides.length - 1))
  return (
    <div className="absolute inset-0 z-0" aria-hidden>
      {slides.map((slide, index) => (
        <div
          key={slide.id ?? index}
          className={cn(
            'absolute inset-0 w-full h-full transition-opacity ease-out',
            index === safeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
          )}
          style={transitionStyle}
        >
          <div
            className="absolute inset-0 w-full h-full bg-cover bg-center"
            style={{
              backgroundImage: `url(${slide.image_url})`,
              objectFit: 'cover',
            }}
          />
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// HeroContent：固定层，不随轮播变化，始终在视觉安全区
// ---------------------------------------------------------------------------

interface HeroContentProps {
  mounted: boolean
}

/**
 * HeroContent：覆盖层，position absolute，z-index 高，永远固定在左侧安全区
 * 不随轮播移动，不挤占布局
 */
function HeroContent({ mounted }: HeroContentProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 z-10 w-full',
        'flex items-center justify-start'
      )}
      aria-hidden={false}
    >
      <div
        className={cn(
          'w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16',
          'flex items-center'
        )}
      >
        <div
          className={cn(
            'max-w-2xl',
            'transition-all duration-700 ease-out',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          )}
        >
        <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase mb-4">
          {HERO_COPY.label}
        </p>
        <h1
          className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight text-white mb-5"
          style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}
        >
          {HERO_COPY.title}
        </h1>
        <p className="text-lg sm:text-xl text-zinc-400 max-w-xl mb-8">
          {HERO_COPY.tagline}
        </p>
        <div className="flex flex-wrap gap-4">
          <Button
            asChild
            size="lg"
            className={cn(
              'bg-white text-zinc-900 font-semibold rounded-md',
              'hover:bg-zinc-200 hover:scale-[1.02] active:scale-[0.98]',
              'transition-all duration-200 shadow-lg shadow-black/20'
            )}
          >
            <Link href={HERO_COPY.primaryHref}>{HERO_COPY.primaryCta}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className={cn(
              'border-zinc-600 text-zinc-300 rounded-md bg-transparent',
              'hover:bg-zinc-800/80 hover:text-white hover:border-zinc-500',
              'active:scale-[0.98] transition-all duration-200'
            )}
          >
            <Link href={HERO_COPY.secondaryHref}>{HERO_COPY.secondaryCta}</Link>
          </Button>
        </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// HeroCarouselSection：轮播即 Hero，80~90vh 全宽，无单独黑色背景层
// ---------------------------------------------------------------------------

/**
 * 首页首屏 - HeroCarouselSection（参考 DigitalStorm CORSA）
 *
 * 结构：
 * - CarouselBackground：轮播仅负责背景（三幕：抽象科技 / 品牌背书 / 结果想象）
 * - Overlay / Mask：暗角与渐变，保证文案可读
 * - HeroContent：固定文案与 CTA，不随轮播变化
 * - 底部与下一区块的视觉分割
 */
export default function HomeSectionBuildCenterHero({
  enabled = true,
  className,
  isRefreshing = false,
}: HomeSectionBuildCenterHeroProps) {
  const [banners, setBanners] = useState<Banner[]>([])
  const [bannerState, setBannerState] = useState<'loading' | 'ready' | 'empty'>('loading')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [mounted, setMounted] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  // 复用原有轮播图片来源：/api/home/banners（与 HomeSectionHero 一致）
  useEffect(() => {
    if (!enabled) return
    abortRef.current = new AbortController()
    const timeoutId = setTimeout(() => {
      if (abortRef.current && !abortRef.current.signal.aborted) abortRef.current.abort()
    }, BANNERS_FETCH_TIMEOUT)
    fetch('/api/home/banners', { cache: 'no-store', signal: abortRef.current.signal })
      .then((res) => res.json())
      .then((result: { data?: Banner[] }) => {
        const list = result?.data && Array.isArray(result.data) ? result.data : []
        setBanners(list)
        setBannerState(list.length > 0 ? 'ready' : 'empty')
      })
      .catch(() => {
        setBanners([])
        setBannerState('empty')
      })
      .finally(() => {
        clearTimeout(timeoutId)
      })
    return () => {
      clearTimeout(timeoutId)
      if (abortRef.current) abortRef.current.abort()
    }
  }, [enabled])

  const slides: ImageSlideItem[] =
    banners.length > 0
      ? banners.map((b) => ({ image_url: b.image_url, id: b.id }))
      : [{ image_url: PLACEHOLDER_IMAGE }]

  const advance = useCallback(() => {
    setCurrentIndex((i) => (i + 1) % Math.max(1, slides.length))
  }, [slides.length])

  useEffect(() => {
    const t = requestAnimationFrame(() => {
      setTimeout(() => setMounted(true), 80)
    })
    return () => cancelAnimationFrame(t)
  }, [])

  useEffect(() => {
    if (isRefreshing || slides.length <= 1) return
    const id = setInterval(advance, CAROUSEL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [advance, isRefreshing, slides.length])

  if (!enabled) return null

  if (isRefreshing) {
    return (
      <section
        className={cn(
          'min-h-[80vh] flex items-center justify-center px-4 py-12 bg-zinc-950',
          className
        )}
        aria-hidden
      >
        <div className="w-full max-w-5xl flex gap-8 items-center">
          <div className="flex-1 space-y-4 animate-pulse">
            <div className="h-4 w-24 rounded bg-zinc-800" />
            <div className="h-10 w-48 rounded bg-zinc-800" />
            <div className="h-5 w-72 rounded bg-zinc-800" />
            <div className="flex gap-4 pt-4">
              <div className="h-11 w-28 rounded bg-zinc-800" />
              <div className="h-11 w-11 rounded border border-zinc-700" />
            </div>
          </div>
          <div className="hidden md:block w-48 h-64 rounded-xl bg-zinc-800/50" />
        </div>
      </section>
    )
  }

  return (
    <section
      className={cn(
        'relative w-full max-w-[1440px] mx-auto min-h-[calc(100vh-72px)] max-h-[calc(100vh-72px)] overflow-hidden',
        className
      )}
      aria-label="装机中心入口"
    >
      {/* 1. CarouselBackground：原有轮播图片铺满 Hero，每张 slide = 一张完整图片 */}
      <CarouselBackground
        slides={slides}
        currentIndex={currentIndex}
        fadeDurationMs={FADE_DURATION_MS}
      />

      {/* 2. Overlay：仅压暗保证文案可读，opacity ≤0.6，右侧须能清晰看到图片主体 */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background: `
            linear-gradient(90deg,
              rgba(0,0,0,0.58) 0%,
              rgba(0,0,0,0.52) 30%,
              rgba(0,0,0,0.28) 55%,
              rgba(0,0,0,0.14) 78%,
              rgba(0,0,0,0.08) 100%
            )
          `,
        }}
      />

      {/* 3. HeroContent：固定层，不随轮播变化 */}
      <HeroContent mounted={mounted} />

      {/* 4. 与下方内容的视觉分割 */}
      <div
        className="absolute bottom-0 left-0 right-0 h-28 pointer-events-none z-10 bg-gradient-to-t from-background to-transparent"
        aria-hidden
      />
    </section>
  )
}
