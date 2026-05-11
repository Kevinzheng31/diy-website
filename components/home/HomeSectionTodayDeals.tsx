'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import TodayDealCard from '@/components/home/TodayDealCard'
import type { HomeSectionProps } from '@/types/homeModule'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Timer, ArrowRight } from 'lucide-react'
import HorizontalScrollContainer from '@/components/ui/HorizontalScrollContainer'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { withLanguageQuery } from '@/utils/i18n/common'

type DataState = 'loading' | 'ready' | 'error'

interface FeaturedDeal {
  id: string
  product_id: string
  original_price: number
  deal_price: number
  discount_percent: number
  saved_amount: number
  product?: {
    id: string
    name: string
    image_url?: string | null
    stock?: number
    status?: string
  }
  is_active: boolean
  sort_order: number
}

interface HomeSectionTodayDealsProps extends HomeSectionProps {
  maxItems?: number
}

export default function HomeSectionTodayDeals({
  enabled = true,
  className,
  maxItems = 6,
}: HomeSectionTodayDealsProps) {
  const { language, t } = useI18n()
  const [deals, setDeals] = useState<FeaturedDeal[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  useEffect(() => {
    if (!enabled) return

    let cancelled = false

    async function loadData() {
      try {
        setDataState('loading')
        setDeals([])

        const response = await fetch(withLanguageQuery(`/api/home/daily-deals?limit=${maxItems}`, language), {
          cache: 'no-store',
        })
        const result = await response.json()

        if (!cancelled && Array.isArray(result?.data)) {
          const validDeals = result.data
            .filter((deal: any) => deal?.product?.id)
            .map((deal: any) => ({
              id: deal.id,
              product_id: deal.product_id,
              product: deal.product,
              original_price: deal.original_price ?? 0,
              deal_price: deal.deal_price ?? 0,
              discount_percent: deal.discount_percent ?? 0,
              saved_amount: deal.saved_amount ?? 0,
              is_active: deal.is_active ?? true,
              sort_order: deal.sort_order ?? 0,
            }))
          setDeals(validDeals)
          setDataState('ready')
        } else if (!cancelled) {
          setDeals([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('[HomeSectionTodayDeals] load failed:', error)
        if (!cancelled) {
          setDeals([])
          setDataState('error')
        }
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [enabled, language, maxItems])

  if (!enabled) return null

  return (
    <section className={`bg-background py-10 ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="apple-panel reveal-up">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-2xl font-semibold">
                    <Link href="/deals/today" className="transition-colors hover:text-primary">
                      {t('home.today.title', '今日特价')}
                    </Link>
                  </CardTitle>
                  <Badge variant="destructive" className="gap-1 rounded-full">
                    <Timer className="h-3 w-3" />
                    {t('home.today.badge', '限时')}
                  </Badge>
                </div>
                <CardDescription>{t('home.today.subtitle', '限时优惠，不容错过')}</CardDescription>
              </div>
              {dataState === 'ready' && deals.length > 0 && (
                <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
                  <Link href="/deals/today" className="gap-1">
                    {t('common.viewMore', '查看更多')}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <HorizontalScrollContainer>
              <div className="flex gap-5" style={{ minWidth: 'fit-content' }}>
                {dataState === 'loading' ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="w-[calc((100%-16px)/2)] flex-shrink-0 space-y-3 sm:w-[calc((100%-32px)/3)] lg:w-[280px]">
                      <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  ))
                ) : dataState === 'error' ? (
                  <div className="w-full flex-shrink-0">
                    <Card className="border-destructive/35 bg-destructive/5">
                      <CardContent className="py-6 text-center">
                        <p className="text-muted-foreground text-sm">{t('common.loadFailedRetry', '加载失败，请稍后重试')}</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : deals.length === 0 ? (
                  <div className="w-full flex-shrink-0">
                    <Card className="bg-muted/30">
                      <CardContent className="py-6 text-center">
                        <p className="text-muted-foreground text-sm">{t('home.today.empty', '暂无特价商品，敬请期待')}</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  deals.map((deal) => {
                    const product = deal.product
                    if (!product) return null

                    return (
                      <div key={deal.id} className="w-[calc((100%-16px)/2)] flex-shrink-0 reveal-up sm:w-[calc((100%-32px)/3)] lg:w-[280px]">
                        <TodayDealCard
                          id={product.id}
                          name={product.name}
                          image={product.image_url || PLACEHOLDER_IMAGE}
                          originalPrice={deal.original_price}
                          dealPrice={deal.deal_price}
                          discountPercent={deal.discount_percent}
                          savedAmount={deal.saved_amount}
                          link={`/products/${product.id}`}
                          stock={product.stock || 0}
                          status={(product.status as 'draft' | 'active' | 'archived') || 'active'}
                        />
                      </div>
                    )
                  })
                )}
              </div>
            </HorizontalScrollContainer>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
