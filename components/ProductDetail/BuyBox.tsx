'use client'

import { useState, useEffect } from 'react'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'
import { getDerivedStatus } from '@/utils/productAvailability'
import { ActionButton } from '@/components/ui/action-button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

interface BuyBoxProps {
  id: string | number
  name: string
  originalPrice: number
  currentPrice: number
  stock: number
  skuType?: 'product' | 'super_deal'
  specs?: any
  imageUrl?: string
  status?: 'ON_SALE' | 'OFF_SALE' | 'active' | 'SOLD_OUT' | 'SCHEDULED' | string
  derived_status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'
  /** 今日特价时传入，用于「省 X」展示，且禁止为负 */
  savedAmount?: number
  /** 加入购物车时的来源标签，如「今日特价」 */
  sourceLabel?: string
}

export default function BuyBox({
  id,
  name,
  originalPrice,
  currentPrice,
  stock,
  skuType = 'product',
  specs,
  imageUrl,
  status = 'ON_SALE',
  derived_status,
  savedAmount: savedAmountProp,
  sourceLabel,
}: BuyBoxProps) {
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  const [quantity, setQuantity] = useState(1)

  const savedAmount = savedAmountProp != null
    ? Math.max(0, Math.round(savedAmountProp * 100) / 100)
    : (originalPrice > currentPrice ? originalPrice - currentPrice : 0)
  const discount = originalPrice > 0 && originalPrice > currentPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0
  
  // MVP 稳定性修复：使用 derived_status 判断是否可购买
  const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock })
  const isAvailable = currentDerivedStatus === 'ON_SALE'

  // Toast 自动消失
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 2000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  // 处理数量变化
  const handleQuantityChange = (delta: number) => {
    const newQuantity = quantity + delta
    if (newQuantity >= 1 && newQuantity <= Math.min(stock, 10)) {
      setQuantity(newQuantity)
    }
  }

  // 处理加入购物车
  const handleAddToCart = () => {
    if (!isAvailable) {
      alert('商品暂时缺货，无法加入购物车')
      return
    }
    
    requireAuth(() => {
      const display = {
        name: name.trim() || `商品 ID: ${id}`,
        image_url: imageUrl,
        specs: specs,
        source_label: sourceLabel ?? (skuType === 'super_deal' ? '超级特惠' : undefined),
      }
      
      // 循环添加指定数量
      for (let i = 0; i < quantity; i++) {
        addToCart(skuType, id, currentPrice, display, originalPrice > currentPrice ? originalPrice : undefined)
      }
      setShowToast(true)
      setQuantity(1) // 重置数量
    })
  }

  return (
    <Card className="sticky top-4 border-0 shadow-sm bg-white">
      <CardContent className="p-6 space-y-5">
        {/* 价格区域 */}
        <div className="space-y-2">
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-primary">
              {formatPriceUSD(currentPrice)}
            </span>
            {originalPrice > currentPrice && (
              <span className="text-base text-muted-foreground line-through">
                {formatPriceUSD(originalPrice)}
              </span>
            )}
          </div>
          
          {/* 优惠信息：节省金额禁止为负，保留 2 位小数 */}
          {discount > 0 && savedAmount >= 0 && (
            <div className="flex items-center gap-2">
              <Badge variant="destructive" className="text-xs">
                省 {formatPriceUSD(savedAmount)}
              </Badge>
              <span className="text-sm text-destructive font-medium">
                {discount}% OFF
              </span>
            </div>
          )}
        </div>

        <Separator />

        {/* 库存状态 */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">库存状态</span>
          <span className={`text-sm font-medium ${isAvailable ? 'text-green-600' : 'text-destructive'}`}>
            {isAvailable 
              ? (stock > 10 ? '现货充足' : `仅剩 ${stock} 件`)
              : '暂时缺货'
            }
          </span>
        </div>

        {/* 配送信息 */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">配送</span>
          <span className="text-sm text-foreground">免费配送</span>
        </div>

        <Separator />

        {/* 数量选择器 */}
        {isAvailable && (
          <div className="space-y-2">
            <span className="text-sm text-muted-foreground">数量</span>
            <div className="flex items-center border rounded-md w-fit">
              <ActionButton
                onClick={() => handleQuantityChange(-1)}
                disabled={quantity <= 1}
                variant="secondary"
                className="w-9 h-9 p-0 min-w-0"
                aria-label="减少数量"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </ActionButton>
              <span className="w-10 text-center font-medium text-foreground tabular-nums">{quantity}</span>
              <ActionButton
                onClick={() => handleQuantityChange(1)}
                disabled={quantity >= Math.min(stock, 10)}
                variant="secondary"
                className="w-9 h-9 p-0 min-w-0"
                aria-label="增加数量"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </ActionButton>
            </div>
          </div>
        )}

        {/* 加入购物车按钮 */}
        <div className="relative pt-1">
          <ActionButton
            onClick={handleAddToCart}
            disabled={!isAvailable}
            className="w-full h-12 text-base"
            variant={isAvailable ? 'primary' : 'secondary'}
          >
            {isAvailable ? (
              <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                加入购物车
              </span>
            ) : (
              '暂时缺货'
            )}
          </ActionButton>
          
          {/* Toast 提示 */}
          {showToast && (
            <div className="absolute bottom-full left-0 right-0 mb-2 flex justify-center pointer-events-none">
              <div className="bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg animate-in fade-in slide-in-from-bottom-2 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                已加入购物车
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* 安全购物保障 */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="flex flex-col items-center gap-1">
            <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span className="text-xs text-muted-foreground">安全支付</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span className="text-xs text-muted-foreground">7天无理由</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
            </svg>
            <span className="text-xs text-muted-foreground">正品保障</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
