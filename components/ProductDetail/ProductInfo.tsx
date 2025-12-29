'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { useAuth } from '@/store/authStore'
import { useWishlist } from '@/hooks/useWishlist'
import { useToast } from '@/components/Toast/ToastContext'
import { formatPriceUSD } from '@/utils/price'

interface ProductInfoProps {
  id: string | number  // 支持字符串（UUID）和数字 ID
  name: string
  brand: string
  category: string
  originalPrice: number
  currentPrice: number
  rating: number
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
  rating,
  reviews,
  stock,
  badge
}: ProductInfoProps) {
  const router = useRouter()
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const { currentUser, isHydrated: isAuthHydrated } = useAuth()
  const { isFavorite, toggleFavorite, isHydrated: isWishlistHydrated } = useWishlist()
  const { showToast: showToastMessage } = useToast()
  const [showToast, setShowToast] = useState(false)
  const discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
  const isFav = isFavorite(id)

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

      {/* 产品名称和收藏按钮 */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 flex-1">{name}</h1>
        {/* 收藏按钮 */}
        {isWishlistHydrated && (
          <button
            onClick={() => {
              // 检查登录状态
              if (!isAuthHydrated) {
                return // 等待认证状态加载完成
              }
              
              if (!currentUser) {
                // 未登录，提示并跳转到登录页
                showToastMessage('请先登录后再进行收藏', 'error')
                const currentPath = window.location.pathname
                router.push(`/login?redirect=${encodeURIComponent(currentPath)}`)
                return
              }
              
              // 已登录，执行收藏操作
              toggleFavorite(id)
            }}
            className="ml-4 w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-all duration-200 hover:scale-110"
            title={isFav ? '已收藏（点击取消）' : '加入收藏'}
          >
            <svg
              className={`w-6 h-6 transition-all duration-200 ${
                isFav
                  ? 'text-yellow-400 fill-yellow-400 scale-110'
                  : 'text-gray-400 hover:text-yellow-400'
              }`}
              fill={isFav ? 'currentColor' : 'none'}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
              />
            </svg>
          </button>
        )}
      </div>

      {/* 评分 */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center">
          {[...Array(5)].map((_, i) => (
            <svg
              key={i}
              className={`w-5 h-5 ${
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
        <span className="text-lg font-semibold text-gray-900">{rating}</span>
        <span className="text-gray-600">({reviews} 条评价)</span>
      </div>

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
        {badge && (
          <span className="px-3 py-1 bg-red-500 text-white rounded text-sm font-semibold">
            {badge}
          </span>
        )}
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

