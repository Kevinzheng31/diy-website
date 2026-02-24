'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ProductCondition } from '@/types/product'

interface ProductHeaderProps {
  name: string
  subtitle?: string
  brand: string
  category: string
  categorySlug?: string
  condition?: ProductCondition
  isDeal?: boolean
  originalPrice: number
  currentPrice: number
  /** 当有今日特价时由外部传入，避免重复计算 */
  discountPercent?: number
}

/**
 * 获取商品成色的显示信息
 */
function getConditionDisplay(condition: ProductCondition) {
  switch (condition) {
    case 'new':
      return { label: '全新', variant: 'default' as const, className: 'bg-green-500 hover:bg-green-600' }
    case 'like_new':
      return { label: '开箱/准新', variant: 'secondary' as const, className: 'bg-blue-500 hover:bg-blue-600 text-white' }
    case 'refurbished':
      return { label: '官方翻新', variant: 'secondary' as const, className: 'bg-orange-500 hover:bg-orange-600 text-white' }
    case 'used':
      return { label: '二手', variant: 'destructive' as const, className: 'bg-amber-600 hover:bg-amber-700' }
    default:
      return { label: '全新', variant: 'default' as const, className: 'bg-green-500 hover:bg-green-600' }
  }
}

export default function ProductHeader({
  name,
  subtitle,
  brand,
  category,
  categorySlug,
  condition = 'new',
  isDeal,
  originalPrice,
  currentPrice,
  discountPercent: discountPercentProp,
}: ProductHeaderProps) {
  const conditionDisplay = getConditionDisplay(condition)
  const discount = discountPercentProp != null
    ? Math.round(discountPercentProp)
    : (originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0)

  // 生成分类链接
  const categoryUrl = categorySlug 
    ? `/categories/${categorySlug}` 
    : `/categories/${category.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardContent className="p-6">
        {/* 面包屑导航 */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <Link href="/" className="hover:text-foreground transition-colors">
            首页
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-foreground transition-colors">
            全部商品
          </Link>
          <span>/</span>
          <Link href={categoryUrl} className="hover:text-foreground transition-colors">
            {category}
          </Link>
        </nav>

        {/* 商品标题区域 */}
        <div className="space-y-3">
          {/* 品牌 */}
          <Link 
            href={`/products?brand=${encodeURIComponent(brand)}`}
            className="text-sm font-medium text-primary hover:underline inline-block"
          >
            {brand}
          </Link>

          {/* 商品名称 */}
          <h1 className="text-2xl font-bold text-foreground leading-tight">
            {name}
          </h1>

          {/* 副标题 */}
          {subtitle && (
            <p className="text-muted-foreground">{subtitle}</p>
          )}

          {/* 状态标签区 */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {/* 商品成色 Badge */}
            <Badge className={conditionDisplay.className}>
              {conditionDisplay.label}
            </Badge>

            {/* 特惠 Badge */}
            {isDeal && (
              <Badge variant="destructive" className="bg-red-500">
                限时特惠
              </Badge>
            )}

            {/* 折扣 Badge */}
            {discount > 0 && (
              <Badge variant="outline" className="border-red-200 text-red-600 bg-red-50">
                {discount}% OFF
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
