/**
 * 轮播横幅组件 - UI 规范改造示例
 * 
 * 改造说明：
 * 1. 强制图片文字加渐变遮罩（linear-gradient 黑色 55% → 透明）
 * 2. 使用 text-on-image 确保文字在图片上清晰可见
 * 3. 使用 banner-content 工具类自动应用合适的文字颜色
 * 4. 确保对比度 ≥ 4.5:1
 */

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import type { Banner } from '@/types/homeContent'

export default function HeroBanner() {
  const [banners, setBanners] = useState<Banner[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadBanners() {
      try {
        const response = await fetch('/api/home/banners')
        const result = await response.json()

        if (result.data && Array.isArray(result.data)) {
          setBanners(result.data)
        }
      } catch (error) {
        console.error('加载轮播失败:', error)
      } finally {
        setLoading(false)
      }
    }

    loadBanners()
  }, [])

  useEffect(() => {
    if (isPaused || banners.length === 0) return

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % banners.length)
    }, 5000)

    return () => clearInterval(timer)
  }, [isPaused, banners.length])

  const goToSlide = (index: number) => {
    setCurrentIndex(index)
  }

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? banners.length - 1 : prevIndex - 1
    )
  }

  const goToNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % banners.length)
  }

  if (loading) {
    return (
      <div className="relative w-full h-[500px] md:h-[600px] bg-gray-200 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-secondary">加载中...</p>
        </div>
      </div>
    )
  }

  if (banners.length === 0) {
    return null
  }

  return (
    <div 
      className="relative w-full h-[500px] md:h-[600px] overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative w-full h-full">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentIndex ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {/* 背景图片区域 - 使用 image-overlay 强制添加渐变遮罩 */}
            <div className="image-overlay absolute inset-0">
              <div 
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${banner.image_url})` }}
              />
              {/* 
                说明：image-overlay 类会自动添加渐变遮罩
                从底部 55% 黑色渐变到透明，确保文字清晰可见
                对比度保证 ≥ 4.5:1
              */}
            </div>

            {/* 内容区域 - 使用 banner-content 和 text-on-image 确保文字清晰 */}
            <div className="banner-content image-overlay-content relative z-10 h-full flex items-center">
              <div className="container mx-auto px-4 md:px-8">
                <div className="max-w-2xl">
                  {/* 标题 - 使用 text-on-image 确保在图片上清晰可见 */}
                  <h2 className="text-4xl md:text-6xl font-bold text-on-image mb-4 animate-fade-in">
                    {banner.title}
                  </h2>
                  
                  {/* 副标题 - 使用 text-on-image 并添加轻微透明度 */}
                  {banner.subtitle && (
                    <p className="text-lg md:text-xl text-on-image mb-8 animate-fade-in-delay opacity-95">
                      {banner.subtitle}
                    </p>
                  )}
                  
                  {/* 按钮 - 使用 text-on-dark 确保在蓝色背景上可见 */}
                  {banner.link_url && (
                    <Link
                      href={banner.link_url}
                      className="inline-block px-8 py-3 bg-blue-600 text-on-dark rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl transform hover:scale-105 transition-transform"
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

      {/* 左右箭头 - 使用 text-on-dark 确保在半透明背景上可见 */}
      <button
        onClick={goToPrevious}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-on-dark p-3 rounded-full transition-all backdrop-blur-sm"
        aria-label="上一张"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        onClick={goToNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-on-dark p-3 rounded-full transition-all backdrop-blur-sm"
        aria-label="下一张"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* 指示器 - 使用 text-on-dark 确保可见 */}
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
    </div>
  )
}

