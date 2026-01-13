'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'
import { getDerivedStatus, isProductAvailable } from '@/utils/productAvailability'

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
  skuType?: 'product' | 'super_deal'  // SKU类型（默认product）
  specs?: any  // 规格信息（用于display快照）
  imageUrl?: string  // 图片URL（用于display快照）
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'  // 统一商品状态枚举
  scheduled_at?: string | null  // 定时上架时间（仅当status=SCHEDULED时使用）
  derived_status?: 'ON_SALE' | 'SOLD_OUT' | 'OFF_SALE' | 'SCHEDULED'  // 派生状态（统一状态模型）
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
  badge,
  skuType = 'product',  // 默认product类型
  specs,
  imageUrl,
  status = 'ON_SALE',  // 默认状态为上架
  scheduled_at,  // 定时上架时间
  derived_status  // 派生状态（统一状态模型）
}: ProductInfoProps) {
  const router = useRouter()
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  const discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
  
  // 使用derived_status判断是否可购买（统一状态模型）
  const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock, scheduled_at })
  const isAvailable = isProductAvailable({ status, stock, derived_status: currentDerivedStatus, scheduled_at })
  
  // 判断是否为定时上架状态
  const isScheduled = currentDerivedStatus === 'SCHEDULED'

  // Toast 自动消失
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  // 处理加入购物车（统一SKU抽象）
  const handleAddToCart = () => {
    // P0修复：如果商品不可售，阻止加入购物车
    if (!isAvailable) {
      alert('商品暂时缺货，无法加入购物车')
      return
    }
    
    requireAuth(() => {
      // 构建display快照
      const display = {
        name: name.trim() || `商品 ID: ${id}`,  // 确保name非空
        image_url: imageUrl,
        specs: specs,
        source_label: skuType === 'super_deal' ? '超级特惠' : undefined
      }
      
      // 传递SKU信息、价格快照和展示快照
      addToCart(skuType, id, currentPrice, display, originalPrice > currentPrice ? originalPrice : undefined)
      setShowToast(true)
    })
  }

  // 处理立即购买（统一SKU抽象）
  const handleBuyNow = () => {
    // P0修复：如果商品不可售，阻止立即购买
    if (!isAvailable) {
      alert('商品暂时缺货，无法立即购买')
      return
    }
    
    requireAuth(() => {
      // 构建display快照
      const display = {
        name: name.trim() || `商品 ID: ${id}`,  // 确保name非空
        image_url: imageUrl,
        specs: specs,
        source_label: skuType === 'super_deal' ? '超级特惠' : undefined
      }
      
      // 传递SKU信息、价格快照和展示快照
      addToCart(skuType, id, currentPrice, display, originalPrice > currentPrice ? originalPrice : undefined)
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

      {/* 标签和库存 - 显示可售状态 */}
      <div className="flex items-center space-x-4">
        {/* badge 字段已从数据库中移除，不再显示 */}
        {isScheduled && scheduled_at ? (
          <span className="text-sm font-semibold text-blue-600">
            将于 {new Date(scheduled_at).toLocaleString('zh-CN', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit'
            })} 上架，敬请期待
          </span>
        ) : (
          <span className={`text-sm font-semibold ${isAvailable ? 'text-green-600' : 'text-red-600'}`}>
            {isAvailable ? (stock > 10 ? `现货 ${stock} 件` : `仅剩 ${stock} 件`) : '暂时缺货'}
          </span>
        )}
      </div>

      {/* 操作按钮 - 根据状态禁用 */}
      <div className="flex space-x-4 pt-4 relative">
        <button
          onClick={handleBuyNow}
          disabled={!isAvailable || isScheduled}
          className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-colors ${
            isAvailable && !isScheduled
              ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {isScheduled ? '定时上架中' : (isAvailable ? '立即购买' : '暂时缺货')}
        </button>
        <button
          onClick={handleAddToCart}
          disabled={!isAvailable || isScheduled}
          className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-colors ${
            isAvailable && !isScheduled
              ? 'bg-orange-500 text-white hover:bg-orange-600 cursor-pointer'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {isScheduled ? '定时上架中' : (isAvailable ? '加入购物车' : '暂时缺货')}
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

