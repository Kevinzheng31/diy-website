'use client'

import Link from 'next/link'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ShoppingCart, Eye, AlertTriangle } from 'lucide-react'
import { formatPriceUSD } from '@/utils/price'
import { useCart } from '@/store/cartStore'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { useRequireAuth } from '@/hooks/useRequireAuth'

interface DealProductCardProps {
  id: string
  name: string
  subtitle?: string
  image: string
  originalPrice: number
  currentPrice: number
  discountPercent: number
  dealType: 'used' | 'like_new' | 'new_deal' | 'clearance'
  stock: number
  maxStock?: number  // 用于计算库存条
  link: string
}

// 特惠类型映射
const dealTypeConfig = {
  used: { label: '二手', color: 'bg-amber-500 hover:bg-amber-500' },
  like_new: { label: '准新', color: 'bg-blue-500 hover:bg-blue-500' },
  new_deal: { label: '限时', color: 'bg-red-500 hover:bg-red-500' },
  clearance: { label: '清仓', color: 'bg-purple-500 hover:bg-purple-500' },
}

export default function DealProductCard({
  id,
  name,
  subtitle,
  image,
  originalPrice,
  currentPrice,
  discountPercent,
  dealType,
  stock,
  maxStock = 20,
  link,
}: DealProductCardProps) {
  const { addToCart, isHydrated } = useCart()
  const requireAuth = useRequireAuth()

  // 防御性处理：禁止使用外部占位图，统一用本地占位图
  const safeName = name || '未命名商品'
  const safeImage = image || PLACEHOLDER_IMAGE
  const safeOriginalPrice = Number(originalPrice) || 0
  const safeCurrentPrice = Number(currentPrice) || 0
  const safeDiscountPercent = Number(discountPercent) || 0
  const safeStock = Number(stock) || 0
  const safeDealType = dealType || 'new_deal'
  const safeLink = link || `/products/${id}`

  const typeConfig = dealTypeConfig[safeDealType] || dealTypeConfig.new_deal
  const isLowStock = safeStock > 0 && safeStock <= 5
  const isOutOfStock = safeStock <= 0
  const stockPercentage = Math.min((safeStock / maxStock) * 100, 100)
  const savedAmount = safeOriginalPrice > safeCurrentPrice ? safeOriginalPrice - safeCurrentPrice : 0

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!isHydrated || isOutOfStock) return

    requireAuth(() => {
      addToCart('super_deal', id, safeCurrentPrice, {
        name: safeName,
        image_url: safeImage,
        specs: undefined,
        source_label: '超级特惠',
      })
    })
  }

  return (
    <Card className="group overflow-hidden hover:shadow-lg transition-shadow duration-200">
      {/* 图片区域 */}
      <Link href={safeLink} className="block relative aspect-square bg-muted overflow-hidden">
        <img
          src={safeImage}
          alt={safeName}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        
        {/* 左上角：类型 Badge */}
        <Badge className={`absolute top-2 left-2 ${typeConfig.color} text-white`}>
          {typeConfig.label}
        </Badge>

        {/* 右上角：折扣 Badge */}
        {safeDiscountPercent > 0 && (
          <Badge variant="destructive" className="absolute top-2 right-2 font-bold">
            -{safeDiscountPercent}%
          </Badge>
        )}

        {/* 售罄遮罩 */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="text-white font-bold text-lg">已售罄</span>
          </div>
        )}
      </Link>

      <CardContent className="p-4">
        {/* 商品名称 */}
        <Link href={safeLink}>
          <h3 className="font-semibold text-sm line-clamp-2 hover:text-primary transition-colors min-h-[2.5rem]">
            {safeName}
          </h3>
        </Link>

        {/* 一句话卖点 */}
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
            {subtitle}
          </p>
        )}

        {/* 价格区 */}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-xl font-bold text-destructive">
            {formatPriceUSD(safeCurrentPrice)}
          </span>
          {safeOriginalPrice > safeCurrentPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPriceUSD(safeOriginalPrice)}
            </span>
          )}
        </div>

        {/* 节省金额提示 */}
        {savedAmount > 0 && (
          <p className="text-xs text-green-600 mt-1">
            立省 {formatPriceUSD(savedAmount)}
          </p>
        )}

        {/* 库存提示 */}
        <div className="mt-3">
          {isOutOfStock ? (
            <div className="flex items-center gap-1 text-muted-foreground">
              <AlertTriangle className="h-3 w-3" />
              <span className="text-xs">暂时缺货</span>
            </div>
          ) : isLowStock ? (
            <>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-orange-600 font-medium flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  仅剩 {safeStock} 件
                </span>
                <span className="text-muted-foreground">抢购中</span>
              </div>
              <Progress 
                value={stockPercentage} 
                className="h-1.5"
                indicatorClassName="bg-orange-500"
              />
            </>
          ) : (
            <div className="flex items-center gap-1 text-muted-foreground">
              <span className="text-xs">库存充足</span>
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0 gap-2">
        <Button
          size="sm"
          className="flex-1"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
        >
          <ShoppingCart className="h-4 w-4 mr-1" />
          加入购物车
        </Button>
        <Button
          size="sm"
          variant="ghost"
          asChild
        >
          <Link href={safeLink}>
            <Eye className="h-4 w-4 mr-1" />
            详情
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
