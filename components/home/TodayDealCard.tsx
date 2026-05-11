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
import { useI18n } from '@/components/i18n/LanguageProvider'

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
  derived_status,
}: TodayDealCardProps) {
  const { t } = useI18n()
  const { addToCart } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)

  const currentDerivedStatus = derived_status || getDerivedStatus({ status, stock })
  const isAvailable = currentDerivedStatus === 'ON_SALE'
  const isOffSale = currentDerivedStatus === 'OFF_SALE'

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
      const display = {
        name: name.trim() || `Product ID: ${id}`,
        image_url: image || undefined,
        specs: undefined,
        source_label: t('product.source.todayDeals', 'Today Deals'),
      }

      addToCart('product', id, dealPrice, display, originalPrice > dealPrice ? originalPrice : undefined)
      setShowToast(true)
    })
  }

  return (
    <Link href={link} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden apple-hover-lift">
        <div className="relative aspect-[4/3] flex-shrink-0 overflow-hidden bg-muted/40">
          <div
            className="h-full w-full bg-cover bg-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            style={{ backgroundImage: `url(${image || PLACEHOLDER_IMAGE})` }}
          />
          <div className="absolute left-3 top-3 z-10">
            <Badge variant="destructive" className="text-xs">
              {t('deal.limitedTime', 'Limited')}
            </Badge>
          </div>

          {isOffSale && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50">
              <Badge variant="secondary" className="px-4 py-1 text-sm">
                {t('product.outOfStock', 'Out of stock')}
              </Badge>
            </div>
          )}
        </div>

        <CardContent className="flex flex-1 flex-col p-4">
          <h3 className="mb-4 min-h-[2.5rem] line-clamp-2 font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
            {name}
          </h3>

          <div className="mb-3 flex items-center justify-between gap-2">
            <Badge variant="destructive" className="min-w-[48px] text-center text-xs">
              -{discountPercent.toFixed(0)}%
            </Badge>
            <div className="flex items-center gap-1 text-xs font-medium text-emerald-600">
              <TrendingDown className="h-3.5 w-3.5" />
              <span>
                {t('deal.saved', 'Saved')} {formatPriceUSD(savedAmount)}
              </span>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-1">
            <div className="text-3xl font-bold text-foreground">{formatPriceUSD(dealPrice)}</div>
            <div className="text-sm text-muted-foreground line-through">{formatPriceUSD(originalPrice)}</div>
          </div>
        </CardContent>

        <CardFooter className="px-4 pb-4 pt-0">
          <div className="relative w-full">
            <ActionButton onClick={handleAddToCart} disabled={!isAvailable} className="h-10 w-full" variant={isAvailable ? 'primary' : 'secondary'}>
              {isAvailable ? t('deal.buyNow', 'Buy now') : t('product.outOfStock', 'Out of stock')}
            </ActionButton>

            {showToast && (
              <div className="absolute -top-12 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground shadow-lg animate-in fade-in slide-in-from-bottom-2">
                {t('product.addedToCart', 'Added to cart')}
              </div>
            )}
          </div>
        </CardFooter>
      </Card>
    </Link>
  )
}
