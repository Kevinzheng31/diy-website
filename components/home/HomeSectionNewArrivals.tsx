'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import type { HomeSectionProps } from '@/types/homeModule'
import type { NewProduct } from '@/types/homeContent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Package, ArrowRight } from 'lucide-react'
import HorizontalScrollContainer from '@/components/ui/HorizontalScrollContainer'

type DataState = 'loading' | 'ready' | 'error'

interface HomeSectionNewArrivalsProps extends HomeSectionProps {
  maxItems?: number
}

/**
 * 新品上市模块
 * 按 created_at 倒序
 * 显示"新品" badge
 */
export default function HomeSectionNewArrivals({ 
  enabled = true, 
  className,
  maxItems = 4 
}: HomeSectionNewArrivalsProps) {
  const [products, setProducts] = useState<NewProduct[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  // 如果模块被禁用，不渲染

  // 加载数据
  useEffect(() => {
    if (!enabled) return

    async function loadData() {
      try {
        setDataState('loading')
        setProducts([])
        
        const response = await fetch('/api/home/new-products', { cache: 'no-store' })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          setProducts(result.data)
          setDataState('ready')
        } else {
          setProducts([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('[HomeSectionNewArrivals] 加载失败:', error)
        setProducts([])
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
                    <Link href="/collections/new" className="hover:text-primary transition-colors">
                      新品上市
                    </Link>
                  </CardTitle>
                  <Badge variant="secondary" className="gap-1 bg-green-100 text-green-700 hover:bg-green-100">
                    <Package className="h-3 w-3" />
                    新品
                  </Badge>
                </div>
                <CardDescription>最新上架的产品</CardDescription>
              </div>
              {dataState === 'ready' && products.length > 0 && (
                <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
                  <Link href="/collections/new" className="gap-1">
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
                  // 加载骨架屏
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex-shrink-0 w-[calc((100%-16px)/2)] lg:w-[280px] space-y-3">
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
                ) : products.length === 0 ? (
                  <div className="w-full flex-shrink-0">
                    <Card className="bg-muted/30">
                      <CardContent className="py-6 text-center">
                        <p className="text-muted-foreground text-sm">暂无新品，敬请期待</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  products.map((newProduct) => {
                    const product = newProduct.product
                    if (!product) return null

                    return (
                      <div key={newProduct.id} className="flex-shrink-0 w-[calc((100%-16px)/2)] lg:w-[280px]">
                        <ProductCard
                          id={product.id}
                          name={product.name}
                          image={product.image_url || PLACEHOLDER_IMAGE}
                          originalPrice={product.price_original || 0}
                          currentPrice={product.price_current || 0}
                          badge="新品"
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
