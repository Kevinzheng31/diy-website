'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { FeaturedDeal } from '@/types/homeContent'

type DataState = 'loading' | 'ready' | 'error'

export default function FeaturedProducts() {
  const [featuredDeals, setFeaturedDeals] = useState<FeaturedDeal[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        setDataState('loading')
        setFeaturedDeals([])
        
        const dealsRes = await fetch('/api/home/daily-deals?limit=4', { cache: 'no-store' })
        const dealsResult = await dealsRes.json()

        if (dealsRes.ok && dealsResult.data && Array.isArray(dealsResult.data)) {
          const validDeals = dealsResult.data.map((deal: any) => ({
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
          setFeaturedDeals(validDeals)
          setDataState('ready')
        } else {
          console.log('[FeaturedProducts] API 返回异常:', dealsResult)
          setFeaturedDeals([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('[FeaturedProducts] 加载数据失败:', error)
        setFeaturedDeals([])
        setDataState('error')
      }
    }

    loadData()
  }, [])

  return (
    <section className="py-12 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-2xl">今日特价</CardTitle>
                  <Badge variant="destructive" className="animate-pulse">
                    限时
                  </Badge>
                </div>
                <CardDescription>限时优惠，错过再等一年</CardDescription>
              </div>
              <Button variant="outline" asChild>
                <Link href="/deals/today">
                  查看更多
                  <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {dataState === 'loading' ? (
                <>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="rounded-xl border bg-card p-4 animate-pulse">
                      <div className="aspect-[4/3] bg-muted rounded-lg mb-4" />
                      <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                      <div className="h-4 bg-muted rounded w-1/2 mb-4" />
                      <div className="h-10 bg-muted rounded" />
                    </div>
                  ))}
                </>
              ) : dataState === 'error' ? (
                <div className="col-span-full">
                  <Card className="border-destructive/50 bg-destructive/5">
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">加载失败，请稍后重试</p>
                    </CardContent>
                  </Card>
                </div>
              ) : dataState === 'ready' && featuredDeals.length === 0 ? (
                <div className="col-span-full">
                  <Card className="bg-muted/50">
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">暂无特价商品，即将上线</p>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                featuredDeals.map((deal) => {
                  const product = deal.product
                  if (!product) return null
                  return (
                    <ProductCard 
                      key={deal.id} 
                      id={product.id}
                      name={product.name}
                      image={product.image_url || PLACEHOLDER_IMAGE}
                      originalPrice={deal.original_price ?? 0}
                      currentPrice={deal.deal_price ?? 0}
                      badge="特价"
                      link={`/products/${product.id}`}
                      stock={product.stock || 0}
                      status={product.status || 'active'}
                    />
                  )
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
