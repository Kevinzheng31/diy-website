'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'

interface ProductCardProps {
  id: string | number  // 支持字符串（UUID）和数字 ID
  name: string
  image: string
  originalPrice: number
  currentPrice: number
  rating: number
  reviews: number
  badge?: string
  link: string
  dealMode?: boolean  // 是否显示特惠样式（优先使用）
  showDealStyle?: boolean  // 是否显示特惠样式（向后兼容，deprecated）
  condition?: 'used' | 'like_new' | 'new'  // 成色说明
}

export default function ProductCard({
  id,
  name,
  image,
  originalPrice,
  currentPrice,
  rating,
  reviews,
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
  
  // 统一处理：dealMode 优先，如果没有则使用 showDealStyle（向后兼容）
  const isDeal = dealMode ?? showDealStyle

  // Toast 自动消失
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  // 处理加入购物车
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    requireAuth(() => {
      addToCart(id)
      setShowToast(true)
    })
  }

  // 获取成色说明文本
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

  // 图片和标签区域（复用）
  const ImageSection = () => (
    <div className="relative h-48 bg-gray-100 overflow-hidden">
      <div 
        className="w-full h-full bg-cover bg-center group-hover:scale-110 transition-transform duration-300"
        style={{ backgroundImage: `url(${image})` }}
      />
      {/* 特惠标签 - 左上角 */}
      {isDeal && (
        <div className="absolute top-2.5 left-2.5 deal-badge z-10">
          🔥 限时特惠
        </div>
      )}
      {/* 标签 */}
      {badge && !isDeal && (
        <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-semibold z-10">
          {badge}
        </div>
      )}
      {/* 折扣标签 */}
      {discount > 0 && (
        <div className="absolute top-2 right-2 bg-orange-500 text-white px-2 py-1 rounded text-xs font-semibold z-10">
          -{discount}%
        </div>
      )}
    </div>
  )

  // 内容区域（复用）
  const ContentSection = () => (
    <div className="p-4">
      {/* 产品名称 */}
      <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
        {name}
      </h3>

      {/* 评分 */}
      <div className="flex items-center mb-2">
        <div className="flex items-center">
          {[...Array(5)].map((_, i) => (
            <svg
              key={i}
              className={`w-4 h-4 ${
                i < Math.floor(rating)
                  ? 'text-yellow-400 fill-current'
                  : 'text-gray-300'
              }`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
        </div>
        <span className="ml-2 text-sm text-gray-600">({reviews})</span>
      </div>

      {/* 价格 */}
      <div className="flex items-center space-x-2 mb-2">
        <span className="text-2xl font-bold text-red-600">{formatPriceUSD(currentPrice)}</span>
        {originalPrice > currentPrice && (
          <span className="text-sm text-gray-500 line-through">{formatPriceUSD(originalPrice)}</span>
        )}
      </div>
      
      {/* 成色说明 */}
      {condition && (
        <div className="mb-3">
          <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
            成色：{getConditionText()}
          </span>
        </div>
      )}

      {/* 加入购物车按钮 */}
      <button
        onClick={handleAddToCart}
        className="w-full px-4 py-2 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors text-sm relative"
      >
        加入购物车
        {/* Toast 提示 */}
        {showToast && (
          <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-3 py-1 rounded-lg shadow-lg text-xs whitespace-nowrap animate-fade-in z-10">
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
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <ImageSection />
            <ContentSection />
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-200">
          <ImageSection />
          <ContentSection />
        </div>
      )}
    </Link>
  )
}
