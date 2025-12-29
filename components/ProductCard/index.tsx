'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { useAuth } from '@/store/authStore'
import { useWishlist } from '@/hooks/useWishlist'
import { useToast } from '@/components/Toast/ToastContext'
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
  link
}: ProductCardProps) {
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
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    requireAuth(() => {
      addToCart(id)
      setShowToast(true)
    })
  }

  // 处理收藏切换
  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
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
  }

  return (
    <Link href={link} className="group">
      <div className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-200">
        {/* 图片区域 */}
        <div className="relative h-48 bg-gray-100 overflow-hidden">
          <div 
            className="w-full h-full bg-cover bg-center group-hover:scale-110 transition-transform duration-300"
            style={{ backgroundImage: `url(${image})` }}
          />
          {/* 收藏按钮 - 右上角 */}
          {isWishlistHydrated && (
            <button
              onClick={handleToggleFavorite}
              className="absolute top-2 right-2 w-8 h-8 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white transition-all duration-200 hover:scale-110 z-10 shadow-sm"
              title={isFav ? '已收藏（点击取消）' : '加入收藏'}
            >
              <svg
                className={`w-5 h-5 transition-all duration-200 ${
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
          {/* 标签 */}
          {badge && (
            <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-semibold z-10">
              {badge}
            </div>
          )}
          {/* 折扣标签 - 如果有收藏按钮，调整位置 */}
          {discount > 0 && (
            <div className={`absolute ${isWishlistHydrated ? 'top-12 right-2' : 'top-2 right-2'} bg-orange-500 text-white px-2 py-1 rounded text-xs font-semibold z-10`}>
              -{discount}%
            </div>
          )}
        </div>

        {/* 内容区域 */}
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
          <div className="flex items-center space-x-2 mb-3">
            <span className="text-2xl font-bold text-red-600">{formatPriceUSD(currentPrice)}</span>
            {originalPrice > currentPrice && (
              <span className="text-sm text-gray-500 line-through">{formatPriceUSD(originalPrice)}</span>
            )}
          </div>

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
      </div>
    </Link>
  )
}

