'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCart } from '@/store/cartStore'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'
import { getDerivedStatus } from '@/utils/productAvailability'
import { ActionButton } from '@/components/ui/action-button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface ProductCardProps {
  id: string | number  // 支持字符串（UUID）和数字 ID
  name: string
  image: string
  originalPrice: number
  currentPrice: number
  badge?: string
  link: string
  dealMode?: boolean  // 是否显示特惠样式（优先使用）
  showDealStyle?: boolean  // 是否显示特惠样式（向后兼容，deprecated）
  condition?: 'used' | 'like_new' | 'new'  // 成色说明
  stock?: number  // 库存数量
  status?: 'draft' | 'active' | 'archived' | string  // P0 统一状态枚举
  scheduled_at?: string | null  // 保留参数兼容性，但不再使用
  derived_status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'  // 兼容历史状态值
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
  condition,
  stock = 0,  // P0修复：默认库存为0
  status = 'active',  // P0: 默认状态为上架
  scheduled_at,  // 定时上架时间
  derived_status  // 派生状态（用于 UI 展示）
}: ProductCardProps) {
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  const discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
  
  // 统一处理：dealMode 优先，如果没有则使用 showDealStyle（向后兼容）
  const isDeal = dealMode ?? showDealStyle
  
  // P0 统一状态模型：使用 derived_status 判断是否可购买
  // 派生状态由 getDerivedStatus() 根据 status + stock 计算
  const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock })
  const isAvailable = currentDerivedStatus === 'ON_SALE'
  
  // 简化状态判断：只有可售和不可售两种情况
  const isOffSale = currentDerivedStatus !== 'ON_SALE'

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

  return (
    <Link href={link} className="group block h-full">
      <Card className={`h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
        isDeal ? 'ring-2 ring-orange-400 ring-offset-2' : ''
      }`}>
        {/* 图片区域 - 占 Card 高度的 50%~60% */}
        <div className="relative aspect-[4/3] bg-muted overflow-hidden">
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
            style={{ backgroundImage: `url(${image || PLACEHOLDER_IMAGE})` }}
          />
          
          {/* 标签区域 */}
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
            {/* 左侧：特惠标签 */}
            {isDeal && (
              <Badge className="bg-gradient-to-r from-orange-500 to-red-500 text-white border-0 shadow-md">
                🔥 限时特惠
              </Badge>
            )}
            
            {/* 右侧：折扣标签 */}
            {discount > 0 && (
              <Badge variant="destructive" className="ml-auto shadow-md">
                -{discount}%
              </Badge>
            )}
          </div>

          {/* 缺货遮罩 */}
          {isOffSale && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <Badge variant="secondary" className="text-sm px-4 py-1">
                暂时缺货
              </Badge>
            </div>
          )}
        </div>

        {/* 内容区域 */}
        <CardContent className="p-5">
          {/* 产品名称 - 最多 2 行 */}
          <h3 className="font-semibold text-foreground line-clamp-2 mb-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
            {name}
          </h3>

          {/* 简短参数说明（成色） */}
          {condition && (
            <p className="text-xs text-muted-foreground mb-3">
              成色：{getConditionText()}
            </p>
          )}

          {/* 价格区域 - 视觉权重最高 */}
          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-2xl font-bold text-primary">
              {formatPriceUSD(currentPrice)}
            </span>
            {originalPrice > currentPrice && (
              <span className="text-sm text-muted-foreground line-through">
                {formatPriceUSD(originalPrice)}
              </span>
            )}
          </div>

          {/* 加入购物车按钮 - Card 内最显眼的元素 */}
          <div className="relative">
            <ActionButton
              onClick={handleAddToCart}
              disabled={!isAvailable}
              className="w-full h-10"
              variant={isAvailable ? 'primary' : 'secondary'}
            >
              {isAvailable ? (
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  加入购物车
                </span>
              ) : '暂时缺货'}
            </ActionButton>
            
            {/* Toast 提示 */}
            {showToast && (
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 z-20">
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  已加入购物车
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
