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
      {/* badge 字段已从数据库中移除，不再显示 */}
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

      {/* rating 和 reviews 字段已从数据库中移除，不再显示评分和评价 */}
      {/* {reviews > 0 && (
        <div className="flex items-center mb-2">
          <span className="text-sm text-gray-600">{reviews} 条评价</span>
        </div>
      )} */}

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
