'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'

interface ProductInfoProps {
  id: string | number  // 支持字符串（UUID）和数字 ID
  name: string
  brand: string
  category: string
  originalPrice: number
  currentPrice: number
  reviews: number
  stock: number
  badge?: string
}

export default function ProductInfo({
  id,
  name,
  brand,
  category,
  originalPrice,
  currentPrice,
  reviews,
  stock,
  badge
}: ProductInfoProps) {
  const router = useRouter()
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  const discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)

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
  const handleAddToCart = () => {
    requireAuth(() => {
      addToCart(id)
      setShowToast(true)
    })
  }

  // 处理立即购买
  const handleBuyNow = () => {
    requireAuth(() => {
      addToCart(id)
      // 延迟跳转，确保购物车已更新
      setTimeout(() => {
        router.push('/checkout')
      }, 100)
    })
  }

  return (
    <div className="space-y-6">
      {/* 品牌和分类 */}
      <div className="flex items-center space-x-4 text-sm text-gray-600">
        <span className="font-semibold text-blue-600">{brand}</span>
        <span>/</span>
        <span>{category}</span>
      </div>

      {/* 产品名称 */}
      <h1 className="text-3xl font-bold text-gray-900">{name}</h1>

      {/* rating 和 reviews 字段已从数据库中移除，不再显示评分和评价 */}
      {/* {reviews > 0 && (
        <div className="flex items-center space-x-4 mb-4">
          <span className="text-gray-600">{reviews} 条评价</span>
        </div>
      )} */}

      {/* 价格 */}
      <div className="py-4 border-t border-b border-gray-200">
        <div className="flex items-baseline space-x-4">
          <span className="text-4xl font-bold text-red-600">
            {formatPriceUSD(currentPrice)}
          </span>
          {originalPrice > currentPrice && (
            <>
              <span className="text-xl text-gray-500 line-through">
                {formatPriceUSD(originalPrice)}
              </span>
              <span className="px-3 py-1 bg-red-100 text-red-600 rounded text-sm font-semibold">
                省 {formatPriceUSD(originalPrice - currentPrice)}
              </span>
            </>
          )}
        </div>
        {discount > 0 && (
          <p className="mt-2 text-sm text-gray-600">
            限时折扣 <span className="text-red-600 font-semibold">-{discount}%</span>
          </p>
        )}
      </div>

      {/* 标签和库存 */}
      <div className="flex items-center space-x-4">
        {/* badge 字段已从数据库中移除，不再显示 */}
        <span className={`text-sm font-semibold ${stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
          {stock > 0 ? `现货 ${stock} 件` : '缺货'}
        </span>
      </div>

      {/* 操作按钮 */}
      <div className="flex space-x-4 pt-4 relative">
        <button
          onClick={handleBuyNow}
          className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          立即购买
        </button>
        <button
          onClick={handleAddToCart}
          className="flex-1 px-6 py-3 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors"
        >
          加入购物车
        </button>
        
        {/* Toast 提示 */}
        {showToast && (
          <div className="absolute bottom-full left-0 right-0 mb-2 flex justify-center">
            <div className="bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg animate-fade-in">
              已加入购物车
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

