'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import type { HomeSectionProps } from '@/types/homeModule'
import type { HotProduct } from '@/types/homeContent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Sparkles, ArrowRight } from 'lucide-react'
import HorizontalScrollContainer from '@/components/ui/HorizontalScrollContainer'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { withLanguageQuery } from '@/utils/i18n/common'

type DataState = 'loading' | 'ready' | 'error'

interface HomeSectionHotProductsProps extends HomeSectionProps {
  maxItems?: number
}

export default function HomeSectionHotProducts({
  enabled = true,
  className,
  maxItems = 8,
}: HomeSectionHotProductsProps) {
  const { language, t } = useI18n()
  const [allProducts, setAllProducts] = useState<HotProduct[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  useEffect(() => {
    if (!enabled) return

    let cancelled = false

    async function loadData() {
      try {
        setDataState('loading')
        setAllProducts([])

        const response = await fetch(withLanguageQuery('/api/home/hot-products', language), { cache: 'no-store' })
        const result = await response.json()

        if (!cancelled && Array.isArray(result?.data)) {
          const validProducts = result.data
            .filter((item: any) => item?.product?.id)
            .slice(0, Math.max(1, maxItems))
          setAllProducts(validProducts)
          setDataState('ready')
        } else if (!cancelled) {
          setAllProducts([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('[HomeSectionHotProducts] load failed:', error)
        if (!cancelled) {
          setAllProducts([])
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
    <section className={`bg-muted/20 py-10 ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="apple-panel reveal-up">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-2xl font-semibold">
                    <Link href="/hot-products" className="hover:text-primary transition-colors">
                      {t('home.hot.title', '热门推荐')}
                    </Link>
                  </CardTitle>
                  <Badge variant="secondary" className="gap-1 bg-slate-100 text-slate-700 hover:bg-slate-100">
                    <Sparkles className="h-3 w-3" />
                    {t('home.hot.badge', '编辑精选')}
                  </Badge>
                </div>
                <CardDescription>{t('home.hot.subtitle', '精心挑选的热门商品')}</CardDescription>
              </div>
              {dataState === 'ready' && allProducts.length > 0 && (
                <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
                  <Link href="/hot-products" className="gap-1">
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
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="w-[calc((100%-16px)/2)] flex-shrink-0 space-y-3 lg:w-[280px]">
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
                ) : allProducts.length === 0 ? (
                  <div className="w-full flex-shrink-0">
                    <Card className="bg-muted/30">
                      <CardContent className="py-6 text-center">
                        <p className="text-muted-foreground text-sm">{t('home.hot.empty', '暂无热门商品，即将上线')}</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  allProducts.map((hotProduct) => {
                    const product = hotProduct.product
                    if (!product) return null

                    return (
                      <div key={hotProduct.id} className="w-[calc((100%-16px)/2)] flex-shrink-0 reveal-up lg:w-[280px]">
                        <ProductCard
                          id={product.id}
                          name={product.name}
                          image={product.image_url || PLACEHOLDER_IMAGE}
                          originalPrice={product.price_original || 0}
                          currentPrice={product.price_current || 0}
                          badge={t('home.hot.badgeTag', '热门')}
                          link={`/products/${product.id}`}
                          stock={(product as any).stock || 0}
                          status={((product as any).status as 'draft' | 'active' | 'archived') || 'active'}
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
