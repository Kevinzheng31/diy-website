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

/**
 * 今日特价模块
 * 必须显示：商品图、商品名、原价/折后价、折扣badge
 * 不显示"已售"
 */
export default function HomeSectionTodayDeals({ 
  enabled = true, 
  className,
  maxItems = 6 
}: HomeSectionTodayDealsProps) {
  const [deals, setDeals] = useState<FeaturedDeal[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  // 如果模块被禁用，不渲染

  // 加载数据
  useEffect(() => {
    if (!enabled) return

    async function loadData() {
      try {
        setDataState('loading')
        setDeals([])
        
        const url = `/api/home/daily-deals?limit=${maxItems}`
        const response = await fetch(url, { cache: 'no-store' })
        const result = await response.json()

        // 唯一数据源：API 已按 getTodayDeals({ limit: maxItems }) 返回，禁止 slice/filter/重新算价
        if (response.ok && result.data && Array.isArray(result.data)) {
          const validDeals = result.data.map((deal: any) => ({
            id: deal.id,
            product_id: deal.product_id,
            product: deal.product,
            original_price: deal.original_price,
            deal_price: deal.deal_price,
            discount_percent: deal.discount_percent,
            saved_amount: deal.saved_amount,
            is_active: deal.is_active ?? true,
            sort_order: deal.sort_order ?? 0,
          }))
          setDeals(validDeals)
          setDataState('ready')
        } else {
          console.log('[HomeSectionTodayDeals] API 返回异常:', result)
          setDeals([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('[HomeSectionTodayDeals] 加载数据失败:', error)
        setDeals([])
        setDataState('error')
      }
    }

    loadData()
  }, [enabled, maxItems])

  if (!enabled) return null

  return (
    <section className={`py-8 bg-background ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-xl font-semibold">
                    <Link href="/deals/today" className="hover:text-primary transition-colors">
                      今日特价
                    </Link>
                  </CardTitle>
                  <Badge variant="destructive" className="gap-1">
                    <Timer className="h-3 w-3" />
                    限时
                  </Badge>
                </div>
                <CardDescription>限时优惠，不容错过</CardDescription>
              </div>
              {dataState === 'ready' && deals.length > 0 && (
                <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
                  <Link href="/deals/today" className="gap-1">
                    查看更多
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <HorizontalScrollContainer>
              <div className="flex gap-4" style={{ minWidth: 'fit-content' }}>
                {dataState === 'loading' ? (
                  // 加载骨架屏 - 6 个占位
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="flex-shrink-0 w-[calc((100%-16px)/2)] sm:w-[calc((100%-32px)/3)] lg:w-[280px] space-y-3">
                      <Skeleton className="aspect-[4/3] w-full rounded-lg" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  ))
                ) : dataState === 'error' ? (
                  <div className="w-full flex-shrink-0">
                    <Card className="border-destructive/50 bg-destructive/5">
                      <CardContent className="py-6 text-center">
                        <p className="text-muted-foreground text-sm">加载失败，请稍后重试</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : dataState === 'ready' && deals.length === 0 ? (
                  <div className="w-full flex-shrink-0">
                    <Card className="bg-muted/30">
                      <CardContent className="py-6 text-center">
                        <p className="text-muted-foreground text-sm">暂无特价商品，敬请期待</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  deals.map((deal) => {
                    const product = deal.product
                    if (!product) return null
                    
                    return (
                      <div key={deal.id} className="flex-shrink-0 w-[calc((100%-16px)/2)] sm:w-[calc((100%-32px)/3)] lg:w-[280px]">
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
