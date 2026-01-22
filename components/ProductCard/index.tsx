'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'
import { getDerivedStatus, isProductAvailable, getDerivedStatusText } from '@/utils/productAvailability'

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
  stock?: number  // P0修复：库存数量
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'  // 统一商品状态枚举
  scheduled_at?: string | null  // 定时上架时间（仅当status=SCHEDULED时使用）
  derived_status?: 'ON_SALE' | 'SOLD_OUT' | 'OFF_SALE' | 'SCHEDULED'  // 派生状态（统一状态模型）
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
  condition,
  stock = 0,  // P0修复：默认库存为0
  status = 'ON_SALE',  // 默认状态为上架
  scheduled_at,  // 定时上架时间
  derived_status  // 派生状态（统一状态模型）
}: ProductCardProps) {
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  const discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
  
  // 统一处理：dealMode 优先，如果没有则使用 showDealStyle（向后兼容）
  const isDeal = dealMode ?? showDealStyle
  
  // 使用derived_status判断是否可购买（统一状态模型）
  const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock, scheduled_at })
  const isAvailable = isProductAvailable({ status, stock, derived_status: currentDerivedStatus, scheduled_at })
  
  // 明确区分 4 种状态
  const isScheduled = currentDerivedStatus === 'SCHEDULED'
  const isSoldOut = currentDerivedStatus === 'SOLD_OUT'
  const isOffSale = currentDerivedStatus === 'OFF_SALE'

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
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    // P0修复：如果商品不可售，阻止加入购物车
    if (!isAvailable) {
      alert('商品暂时缺货，无法加入购物车')
      return
    }
    
    requireAuth(() => {
      // 根据link判断SKU类型：如果link以/deals/开头，则是super_deal，否则是product
      const skuType = link.startsWith('/deals/') ? 'super_deal' : 'product'
      
      // 构建display快照
      const display = {
        name: name.trim() || `商品 ID: ${id}`,  // 确保name非空
        image_url: image || undefined,
        specs: undefined,  // ProductCard组件没有specs信息
        source_label: isDeal ? '超级特惠' : undefined
      }
      
      // 传递SKU信息、价格快照和展示快照
      addToCart(skuType, id, currentPrice, display, originalPrice > currentPrice ? originalPrice : undefined)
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

      {/* SCHEDULED 状态提示 */}
      {isScheduled && scheduled_at && (
        <div className="mb-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-700 font-medium">
            {getDerivedStatusText('SCHEDULED', scheduled_at)}
          </p>
        </div>
      )}

      {/* SOLD_OUT 状态提示 */}
      {isSoldOut && (
        <div className="mb-2 px-3 py-2 bg-orange-50 border border-orange-200 rounded-lg">
          <p className="text-xs text-orange-700 font-medium">
            商品已售空
          </p>
        </div>
      )}

      {/* OFF_SALE 状态提示（虽然 API 已过滤，但为了完整性保留） */}
      {isOffSale && (
        <div className="mb-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-xs text-gray-700 font-medium">
            商品已下架
          </p>
        </div>
      )}

      {/* 加入购物车按钮 - 根据状态禁用 */}
      <button
        onClick={handleAddToCart}
        disabled={!isAvailable || isScheduled || isSoldOut || isOffSale}
        className={`w-full px-4 py-2 rounded-lg font-semibold transition-colors text-sm relative ${
          isAvailable && !isScheduled && !isSoldOut && !isOffSale
            ? 'bg-orange-500 text-white hover:bg-orange-600 cursor-pointer'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        {isScheduled 
          ? '即将上架' 
          : isSoldOut 
            ? '已售空' 
            : isOffSale 
              ? '已下架' 
              : isAvailable 
                ? '加入购物车' 
                : '暂时缺货'}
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
