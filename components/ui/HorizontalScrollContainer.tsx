'use client'

import { useRef, useState, useEffect, useCallback, ReactNode } from 'react'

interface HorizontalScrollContainerProps {
  children: ReactNode
  /** 滚动步长（像素），默认 400 */
  scrollStep?: number
  /** 自定义容器类名 */
  className?: string
  /** 自定义内容容器类名 */
  contentClassName?: string
}

/**
 * 统一的横向滚动容器组件
 * 
 * 功能：
 * - 自动检测是否需要滚动（scrollWidth > clientWidth）
 * - 显示/隐藏左右箭头（根据滚动位置）
 * - 显示/隐藏左右边缘渐变遮罩（根据滚动位置）
 * - 支持点击箭头滚动
 * - 支持鼠标滚轮/触控滑动，并实时更新箭头和遮罩状态
 */
export default function HorizontalScrollContainer({
  children,
  scrollStep = 400,
  className = '',
  contentClassName = '',
}: HorizontalScrollContainerProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [hasOverflow, setHasOverflow] = useState(false)

  // 更新滚动状态
  const updateScrollState = useCallback(() => {
    const container = scrollContainerRef.current
    if (!container) {
      setCanScrollLeft(false)
      setCanScrollRight(false)
      setHasOverflow(false)
      return
    }

    const { scrollLeft, scrollWidth, clientWidth } = container
    const maxScrollLeft = scrollWidth - clientWidth
    
    // 检查是否有溢出
    const overflow = scrollWidth > clientWidth
    setHasOverflow(overflow)

    // 更新箭头状态（允许 1px 误差，避免浮点数精度问题）
    setCanScrollLeft(overflow && scrollLeft > 1)
    setCanScrollRight(overflow && scrollLeft < maxScrollLeft - 1)
  }, [])

  // 初始化时检查
  useEffect(() => {
    updateScrollState()
    
    // 监听窗口大小变化
    const handleResize = () => {
      // 延迟一下，确保 DOM 更新完成
      setTimeout(updateScrollState, 100)
    }
    window.addEventListener('resize', handleResize)
    
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [updateScrollState])

  // 监听内容变化（children 变化时重新检查）
  useEffect(() => {
    // 延迟检查，确保 DOM 更新完成
    const timer = setTimeout(updateScrollState, 100)
    return () => clearTimeout(timer)
  }, [children, updateScrollState])

  // 滚动事件处理
  useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    container.addEventListener('scroll', updateScrollState)
    return () => {
      container.removeEventListener('scroll', updateScrollState)
    }
  }, [updateScrollState])

  // 左箭头点击
  const scrollLeft = useCallback(() => {
    const container = scrollContainerRef.current
    if (!container) return
    
    container.scrollBy({
      left: -scrollStep,
      behavior: 'smooth',
    })
  }, [scrollStep])

  // 右箭头点击
  const scrollRight = useCallback(() => {
    const container = scrollContainerRef.current
    if (!container) return
    
    container.scrollBy({
      left: scrollStep,
      behavior: 'smooth',
    })
  }, [scrollStep])

  return (
    <div className={`relative ${className}`}>
      {/* 左箭头 */}
      {hasOverflow && canScrollLeft && (
        <button
          onClick={scrollLeft}
          className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 rounded-full bg-background border shadow-md flex items-center justify-center hover:bg-muted transition-colors"
          aria-label="向左滚动"
        >
          <svg className="h-5 w-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* 滚动容器 */}
      <div className="relative overflow-hidden">
        {/* 左侧渐变遮罩 */}
        {hasOverflow && canScrollLeft && (
          <div
            className="absolute left-0 top-0 bottom-0 w-16 z-[5] pointer-events-none"
            style={{
              background: 'linear-gradient(to right, hsl(var(--card)) 0%, transparent 100%)',
            }}
          />
        )}

        {/* 内容容器 */}
        <div
          ref={scrollContainerRef}
          className={`overflow-x-auto scrollbar-hide ${contentClassName}`}
          style={{
            scrollbarWidth: 'none', // Firefox
            msOverflowStyle: 'none', // IE/Edge
          }}
        >
          {children}
        </div>

        {/* 右侧渐变遮罩 */}
        {hasOverflow && canScrollRight && (
          <div
            className="absolute right-0 top-0 bottom-0 w-16 z-[5] pointer-events-none"
            style={{
              background: 'linear-gradient(to left, hsl(var(--card)) 0%, transparent 100%)',
            }}
          />
        )}
      </div>

      {/* 右箭头 */}
      {hasOverflow && canScrollRight && (
        <button
          onClick={scrollRight}
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 rounded-full bg-background border shadow-md flex items-center justify-center hover:bg-muted transition-colors"
          aria-label="向右滚动"
        >
          <svg className="h-5 w-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* 隐藏滚动条样式（Webkit） */}
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  )
}
