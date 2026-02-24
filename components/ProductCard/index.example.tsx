/**
 * 产品卡片组件 - UI 规范改造示例
 * 
 * 改造说明：
 * 1. 使用语义化颜色类名（text-primary, text-secondary）
 * 2. 确保文字与背景对比度 ≥ 4.5:1
 * 3. 图片区域使用 image-overlay 工具类（如果需要在图片上显示文字）
 * 4. 卡片内容使用 card-content 工具类
 */

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'

interface ProductCardProps {
  id: string | number
  name: string
  image: string
  originalPrice: number
  currentPrice: number
  badge?: string
  link: string
  dealMode?: boolean
  showDealStyle?: boolean
  condition?: 'used' | 'like_new' | 'new'
}

export default function ProductCard({
  id,
  name,
  image,
  originalPrice,
  currentPrice,
  badge,
  link,
  dealMode,
  showDealStyle = false,
  condition
}: ProductCardProps) {
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  const discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
  
  const isDeal = dealMode ?? showDealStyle

  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    requireAuth(() => {
      addToCart(
        'product',
        id,
        currentPrice,
        {
          name: name.trim() || `Product ${id}`,
          image_url: image || undefined,
          specs: undefined,
          source_label: isDeal ? '特价' : undefined
        },
        originalPrice > currentPrice ? originalPrice : undefined
      )
      setShowToast(true)
    })
  }

  const getConditionText = () => {
    switch (condition) {
      case 'used':
        return '二手'
      case 'like_new':
        return '基本全新'
      case 'new':
        return '全新'
      default:
        return ''
    }
  }

  // 图片区域 - 如果需要在图片上显示文字，使用 image-overlay 类
  const ImageSection = () => (
    <div className="relative h-48 bg-gray-100 overflow-hidden">
      <div 
        className="w-full h-full bg-cover bg-center group-hover:scale-110 transition-transform duration-300"
        style={{ backgroundImage: `url(${image})` }}
      />
      {/* 如果需要在图片上显示文字，添加 image-overlay 类 */}
      {/* <div className="image-overlay absolute inset-0">
        <div className="image-overlay-content absolute bottom-0 left-0 right-0 p-4">
          <p className="text-on-image text-sm font-semibold">图片上的文字</p>
        </div>
      </div> */}
      
      {/* 特惠标签 - 使用 text-on-dark 确保在深色背景上可见 */}
      {isDeal && (
        <div className="absolute top-2.5 left-2.5 deal-badge z-10">
          🔥 限时特惠
        </div>
      )}
      
      {/* 折扣标签 - 使用 text-on-dark 确保在橙色背景上可见 */}
      {discount > 0 && (
        <div className="absolute top-2 right-2 bg-orange-500 text-on-dark px-2 py-1 rounded text-xs font-semibold z-10">
          -{discount}%
        </div>
      )}
    </div>
  )

  // 内容区域 - 使用 card-content 工具类自动应用语义化颜色
  const ContentSection = () => (
    <div className="card-content p-4">
      {/* 产品名称 - 使用 text-primary 确保对比度 ≥ 4.5:1 */}
      <h3 className="text-lg font-semibold text-primary mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
        {name}
      </h3>

      {/* 价格 - 使用 text-primary 和 text-secondary 确保清晰可见 */}
      <div className="flex items-center space-x-2 mb-2">
        <span className="text-2xl font-bold text-red-600">{formatPriceUSD(currentPrice)}</span>
        {originalPrice > currentPrice && (
          <span className="text-sm text-secondary line-through">{formatPriceUSD(originalPrice)}</span>
        )}
      </div>
      
      {/* 成色说明 - 使用 text-muted 弱化显示 */}
      {condition && (
        <div className="mb-3">
          <span className="text-xs text-muted surface-variant px-2 py-1 rounded">
            成色：{getConditionText()}
          </span>
        </div>
      )}

      {/* 加入购物车按钮 - 使用 text-on-dark 确保在橙色背景上可见 */}
      <button
        onClick={handleAddToCart}
        className="w-full px-4 py-2 bg-orange-500 text-on-dark rounded-lg font-semibold hover:bg-orange-600 transition-colors text-sm relative"
      >
        加入购物车
        {showToast && (
          <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-green-500 text-on-dark px-3 py-1 rounded-lg shadow-lg text-xs whitespace-nowrap animate-fade-in z-10">
            已加入购物车
          </div>
        )}
      </button>
    </div>
  )

  return (
    <Link href={link} className="group block">
      {isDeal ? (
        <div className="deal-gradient-border">
          <div className="surface-elevated rounded-xl shadow-md overflow-hidden">
            <ImageSection />
            <ContentSection />
          </div>
        </div>
      ) : (
        <div className="surface-elevated rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-200">
          <ImageSection />
          <ContentSection />
        </div>
      )}
    </Link>
  )
}

