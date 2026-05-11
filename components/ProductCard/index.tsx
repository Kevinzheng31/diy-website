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
import { useI18n } from '@/components/i18n/LanguageProvider'

interface ProductCardProps {
  id: string | number
  name: string
  image: string
  originalPrice: number
  currentPrice: number
  badge?: string
  link: string
  dealMode?: boolean
  showDealStyle?: boolean
  condition?: 'used' | 'like_new' | 'new'
  stock?: number
  status?: 'draft' | 'active' | 'archived' | string
  scheduled_at?: string | null
  derived_status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'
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
  stock = 0,
  status = 'active',
  derived_status,
}: ProductCardProps) {
  const { t } = useI18n()
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)
  const discount = originalPrice > 0 ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0

  const isDeal = dealMode ?? showDealStyle
  const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock })
  const isAvailable = currentDerivedStatus === 'ON_SALE'
  const isOffSale = currentDerivedStatus !== 'ON_SALE'

  useEffect(() => {
    if (!showToast) return
    const timer = setTimeout(() => setShowToast(false), 2000)
    return () => clearTimeout(timer)
  }, [showToast])

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!isAvailable) {
      alert(t('product.outOfStock', 'Out of stock'))
      return
    }

    requireAuth(() => {
      const skuType = link.startsWith('/deals/') ? 'super_deal' : 'product'
      const display = {
        name: name.trim() || `Product ID: ${id}`,
        image_url: image || undefined,
        specs: undefined,
        source_label: isDeal ? t('product.source.superDeals', 'Super Deals') : undefined,
      }

      addToCart(skuType, id, currentPrice, display, originalPrice > currentPrice ? originalPrice : undefined)
      setShowToast(true)
    })
  }

  const getConditionText = () => {
    switch (condition) {
      case 'used':
        return t('product.condition.used', 'Used')
      case 'like_new':
        return t('product.condition.like_new', 'Like New')
      case 'new':
        return t('product.condition.new', 'New')
      default:
        return ''
    }
  }

  return (
    <Link href={link} className="group block h-full">
      <Card className={`h-full overflow-hidden apple-hover-lift ${isDeal ? 'ring-1 ring-primary/35 ring-offset-2' : ''}`}>
        <div className="relative aspect-[4/3] overflow-hidden bg-muted/40">
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            style={{ backgroundImage: `url(${image || PLACEHOLDER_IMAGE})` }}
          />

          <div className="absolute left-3 right-3 top-3 flex items-start justify-between">
            {isDeal && <Badge className="border-0 bg-slate-900/85 text-white shadow-md">{t('deal.limitedTime', 'Limited')}</Badge>}
            {discount > 0 && <Badge variant="destructive" className="ml-auto shadow-md">-{discount}%</Badge>}
          </div>

          {isOffSale && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <Badge variant="secondary" className="px-4 py-1 text-sm">{t('product.outOfStock', 'Out of stock')}</Badge>
            </div>
          )}
        </div>

        <CardContent className="p-5">
          <h3 className="mb-2 min-h-[2.5rem] line-clamp-2 font-semibold text-foreground transition-colors group-hover:text-primary">
            {name}
          </h3>

          {condition && (
            <p className="mb-3 text-xs text-muted-foreground">
              {t('product.condition', 'Condition')}: {getConditionText()}
            </p>
          )}

          <div className="mb-4 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-primary">{formatPriceUSD(currentPrice)}</span>
            {originalPrice > currentPrice && <span className="text-sm text-muted-foreground line-through">{formatPriceUSD(originalPrice)}</span>}
          </div>

          <div className="relative">
            <ActionButton onClick={handleAddToCart} disabled={!isAvailable} className="h-10 w-full" variant={isAvailable ? 'primary' : 'secondary'}>
              {isAvailable ? t('product.addToCart', 'Add to cart') : t('product.outOfStock', 'Out of stock')}
            </ActionButton>

            {showToast && (
              <div className="absolute -top-12 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-green-600 px-4 py-2 text-sm text-white shadow-lg animate-in fade-in slide-in-from-bottom-2">
                {t('product.addedToCart', 'Added to cart')}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
