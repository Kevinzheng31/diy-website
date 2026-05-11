'use client'

import { useRef, useState, useEffect, useCallback, ReactNode } from 'react'

interface HorizontalScrollContainerProps {
  children: ReactNode
  /** 婊氬姩姝ラ暱锛堝儚绱狅級锛岄粯璁?400 */
  scrollStep?: number
  /** 鑷畾涔夊鍣ㄧ被鍚?*/
  className?: string
  /** 鑷畾涔夊唴瀹瑰鍣ㄧ被鍚?*/
  contentClassName?: string
}

/**
 * 缁熶竴鐨勬í鍚戞粴鍔ㄥ鍣ㄧ粍浠?
 * 
 * 鍔熻兘锛?
 * - 鑷姩妫€娴嬫槸鍚﹂渶瑕佹粴鍔紙scrollWidth > clientWidth锛?
 * - 鏄剧ず/闅愯棌宸﹀彸绠ご锛堟牴鎹粴鍔ㄤ綅缃級
 * - 鏄剧ず/闅愯棌宸﹀彸杈圭紭娓愬彉閬僵锛堟牴鎹粴鍔ㄤ綅缃級
 * - 鏀寔鐐瑰嚮绠ご婊氬姩
 * - 鏀寔榧犳爣婊氳疆/瑙︽帶婊戝姩锛屽苟瀹炴椂鏇存柊绠ご鍜岄伄缃╃姸鎬?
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

  // 鏇存柊婊氬姩鐘舵€?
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
    
    // 妫€鏌ユ槸鍚︽湁婧㈠嚭
    const overflow = scrollWidth > clientWidth
    setHasOverflow(overflow)

    // 鏇存柊绠ご鐘舵€侊紙鍏佽 1px 璇樊锛岄伩鍏嶆诞鐐规暟绮惧害闂锛?
    setCanScrollLeft(overflow && scrollLeft > 1)
    setCanScrollRight(overflow && scrollLeft < maxScrollLeft - 1)
  }, [])

  // 鍒濆鍖栨椂妫€鏌?
  useEffect(() => {
    updateScrollState()
    
    // 鐩戝惉绐楀彛澶у皬鍙樺寲
    const handleResize = () => {
      // 寤惰繜涓€涓嬶紝纭繚 DOM 鏇存柊瀹屾垚
      setTimeout(updateScrollState, 100)
    }
    window.addEventListener('resize', handleResize)
    
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [updateScrollState])

  // 鐩戝惉鍐呭鍙樺寲锛坈hildren 鍙樺寲鏃堕噸鏂版鏌ワ級
  useEffect(() => {
    // 寤惰繜妫€鏌ワ紝纭繚 DOM 鏇存柊瀹屾垚
    const timer = setTimeout(updateScrollState, 100)
    return () => clearTimeout(timer)
  }, [children, updateScrollState])

  // 婊氬姩浜嬩欢澶勭悊
  useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    container.addEventListener('scroll', updateScrollState)
    return () => {
      container.removeEventListener('scroll', updateScrollState)
    }
  }, [updateScrollState])

  // 宸︾澶寸偣鍑?
  const scrollLeft = useCallback(() => {
    const container = scrollContainerRef.current
    if (!container) return
    
    container.scrollBy({
      left: -scrollStep,
      behavior: 'smooth',
    })
  }, [scrollStep])

  // 鍙崇澶寸偣鍑?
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
      {/* 宸︾澶?*/}
      {hasOverflow && canScrollLeft && (
        <button
          onClick={scrollLeft}
          className="absolute left-0 top-1/2 z-10 flex h-10 w-10 -translate-x-4 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/82 shadow-[0_10px_22px_rgba(15,23,42,0.14)] transition-all duration-300 hover:-translate-y-[52%] hover:bg-white"
          aria-label="鍚戝乏婊氬姩"
        >
          <svg className="h-5 w-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* 婊氬姩瀹瑰櫒 */}
      <div className="relative overflow-hidden">
        {/* 宸︿晶娓愬彉閬僵 */}
        {hasOverflow && canScrollLeft && (
          <div
            className="absolute left-0 top-0 bottom-0 w-16 z-[5] pointer-events-none"
            style={{
              background: 'linear-gradient(to right, hsl(var(--card)) 0%, transparent 100%)',
            }}
          />
        )}

        {/* 鍐呭瀹瑰櫒 */}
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

        {/* 鍙充晶娓愬彉閬僵 */}
        {hasOverflow && canScrollRight && (
          <div
            className="absolute right-0 top-0 bottom-0 w-16 z-[5] pointer-events-none"
            style={{
              background: 'linear-gradient(to left, hsl(var(--card)) 0%, transparent 100%)',
            }}
          />
        )}
      </div>

      {/* 鍙崇澶?*/}
      {hasOverflow && canScrollRight && (
        <button
          onClick={scrollRight}
          className="absolute right-0 top-1/2 z-10 flex h-10 w-10 translate-x-4 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/82 shadow-[0_10px_22px_rgba(15,23,42,0.14)] transition-all duration-300 hover:-translate-y-[52%] hover:bg-white"
          aria-label="鍚戝彸婊氬姩"
        >
          <svg className="h-5 w-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* 闅愯棌婊氬姩鏉℃牱寮忥紙Webkit锛?*/}
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  )
}

