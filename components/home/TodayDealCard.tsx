'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { TrendingDown } from 'lucide-react'
import { useCart } from '@/store/cartStore'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'
import { getDerivedStatus } from '@/utils/productAvailability'
import { ActionButton } from '@/components/ui/action-button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface TodayDealCardProps {
  id: string | number
  name: string
  image: string
  originalPrice: number
  dealPrice: number
  discountPercent: number
  savedAmount: number
  link: string
  stock?: number
  status?: 'draft' | 'active' | 'archived' | string
  derived_status?: 'ON_SALE' | 'OFF_SALE'
}

/**
 * 今日特价专用卡片组件
 * 
 * 严格遵循 shadcn dashboard 风格：
 * - 使用 CardHeader、CardContent、CardFooter 语义结构
 * - 克制、干净、专业的视觉风格
 * - 禁止高饱和色边框和背景
 * - 只允许 1 个 primary accent（CTA Button）
 */
export default function TodayDealCard({
  id,
  name,
  image,
  originalPrice,
  dealPrice,
  discountPercent,
  savedAmount,
  link,
  stock = 0,
  status = 'active',
  derived_status
}: TodayDealCardProps) {
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  
  // P0 统一状态模型：使用 derived_status 判断是否可购买
  const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock })
  const isAvailable = currentDerivedStatus === 'ON_SALE'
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

  // 处理加入购物车
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!isAvailable) {
      alert('商品暂时缺货，无法加入购物车')
      return
    }
    
    requireAuth(() => {
      const display = {
        name: name.trim() || `商品 ID: ${id}`,
        image_url: image || undefined,
        specs: undefined,
        source_label: '今日特价'
      }
      
      addToCart('product', id, dealPrice, display, originalPrice > dealPrice ? originalPrice : undefined)
      setShowToast(true)
    })
  }

  return (
    <Link href={link} className="group block h-full">
      <Card className="h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 flex flex-col">
        {/* Image - 左上角有"限时特价"红色 Badge */}
        <div className="relative bg-muted overflow-hidden flex-shrink-0 aspect-[4/3]">
          <div 
            className="w-full h-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
            style={{ backgroundImage: `url(${image || PLACEHOLDER_IMAGE})` }}
          />

          {/* 商品图左上角"限时特价"红色 Badge */}
          <div className="absolute top-3 left-3 z-10">
            <Badge variant="destructive" className="text-xs font-semibold">
              限时特价
            </Badge>
          </div>

          {/* 缺货遮罩 */}
          {isOffSale && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
              <Badge variant="secondary" className="text-sm px-4 py-1">
                暂时缺货
              </Badge>
            </div>
          )}
        </div>

        {/* CardContent */}
        <CardContent className="flex flex-col flex-1 p-4">
          {/* Title - 最多 2 行，ellipsis */}
          <h3 className="font-semibold text-foreground line-clamp-2 leading-tight mb-4 group-hover:text-primary transition-colors min-h-[2.5rem]">
            {name}
          </h3>

          {/* 折扣信息层 - 放在价格区域上方，形成"解释层" */}
          <div className="flex items-center justify-between gap-2 mb-3">
            {/* 折扣百分比 - 使用红色 Badge variant="destructive" */}
            <Badge variant="destructive" className="text-xs font-semibold min-w-[48px] text-center">
              -{discountPercent.toFixed(0)}%
            </Badge>
            
            {/* 节省金额 - 单独一行，绿色（emerald）+ TrendingDown icon */}
            <div className="flex items-center gap-1 text-emerald-600 text-xs font-medium">
              <TrendingDown className="h-3.5 w-3.5" />
              <span>节省 {formatPriceUSD(savedAmount)}</span>
            </div>
          </div>

          {/* PriceBlock - 特价价（最大字号）+ 删除线原价 */}
          <div className="flex flex-col gap-1 mt-auto">
            {/* 折后价 - 卡片中字号最大元素（text-3xl + font-bold） */}
            <div className="text-3xl font-bold text-foreground">
              {formatPriceUSD(dealPrice)}
            </div>
            
            {/* 原价 - 灰色 + 删除线（text-muted-foreground + line-through） */}
            <div className="text-sm text-muted-foreground line-through">
              {formatPriceUSD(originalPrice)}
            </div>
          </div>
        </CardContent>

        {/* CTA 按钮 */}
        <CardFooter className="pt-0 px-4 pb-4">
          <div className="relative w-full">
            <ActionButton
              onClick={handleAddToCart}
              disabled={!isAvailable}
              className="w-full h-10"
              variant={isAvailable ? 'primary' : 'secondary'}
            >
              {isAvailable ? '立即抢购' : '暂时缺货'}
            </ActionButton>
            
            {/* Toast 提示 */}
            {showToast && (
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-4 py-2 rounded-lg shadow-lg text-sm whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 z-20">
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  已加入购物车
                </span>
              </div>
            )}
          </div>
        </CardFooter>
      </Card>
    </Link>
  )
}
