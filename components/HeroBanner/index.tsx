'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Banner {
  id: number
  title: string
  description: string
  image: string
  link: string
  buttonText: string
}

const banners: Banner[] = [
  {
    id: 1,
    title: '新品上市',
    description: '最新RTX 40系列显卡震撼登场，性能提升50%',
    image: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=1920&h=800&fit=crop',
    link: '/products/gpu',
    buttonText: '立即查看'
  },
  {
    id: 2,
    title: '装机配置推荐',
    description: '专业团队为您推荐高性价比装机方案',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=1920&h=800&fit=crop',
    link: '/build',
    buttonText: '查看配置'
  },
  {
    id: 3,
    title: '限时特惠',
    description: '热门硬件产品限时折扣，错过再等一年',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1920&h=800&fit=crop',
    link: '/products',
    buttonText: '立即抢购'
  }
]

export default function HeroBanner() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  // 自动轮播
  useEffect(() => {
    if (isPaused) return

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % banners.length)
    }, 5000) // 5秒切换一次

    return () => clearInterval(timer)
  }, [isPaused])

  // 切换到指定索引
  const goToSlide = (index: number) => {
    setCurrentIndex(index)
  }

  // 上一张
  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? banners.length - 1 : prevIndex - 1
    )
  }

  // 下一张
  const goToNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % banners.length)
  }

  return (
    <div 
      className="relative w-full h-[500px] md:h-[600px] overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* 轮播图片 */}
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
              style={{ backgroundImage: `url(${banner.image})` }}
            >
              {/* 渐变遮罩 */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/30" />
            </div>

            {/* 内容 */}
            <div className="relative z-10 h-full flex items-center">
              <div className="container mx-auto px-4 md:px-8">
                <div className="max-w-2xl">
                  <h2 className="text-4xl md:text-6xl font-bold text-white mb-4 animate-fade-in">
                    {banner.title}
                  </h2>
                  <p className="text-lg md:text-xl text-gray-200 mb-8 animate-fade-in-delay">
                    {banner.description}
                  </p>
                  <Link
                    href={banner.link}
                    className="inline-block px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl transform hover:scale-105 transition-transform"
                  >
                    {banner.buttonText}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 左右箭头 */}
      <button
        onClick={goToPrevious}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-all backdrop-blur-sm"
        aria-label="上一张"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        onClick={goToNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-all backdrop-blur-sm"
        aria-label="下一张"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* 指示器 */}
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

