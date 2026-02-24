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

type DataState = 'loading' | 'ready' | 'error'

interface HomeSectionHotProductsProps extends HomeSectionProps {
  maxItems?: number
}

/**
 * 热销产品模块
 * 文案使用：热门推荐 / 编辑精选
 * 
 * 使用统一的横向滚动容器实现：
 * - 横向滚动展示所有商品
 * - 自动显示/隐藏左右箭头和渐变遮罩
 */
export default function HomeSectionHotProducts({ 
  enabled = true, 
  className,
}: HomeSectionHotProductsProps) {
  const [allProducts, setAllProducts] = useState<HotProduct[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  // 如果模块被禁用，不渲染

  // 加载数据
  useEffect(() => {
    if (!enabled) return

    async function loadData() {
      try {
        setDataState('loading')
        setAllProducts([])
        
        const response = await fetch('/api/home/hot-products', { cache: 'no-store' })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          const validProducts = result.data.filter((item: any) => item.product && item.product.id)
          setAllProducts(validProducts)
          setDataState('ready')
        } else {
          setAllProducts([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('[HomeSectionHotProducts] 加载失败:', error)
        setAllProducts([])
        setDataState('error')
      }
    }

    loadData()
  }, [enabled])

  if (!enabled) return null

  return (
    <section className={`py-8 bg-muted/30 ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-xl font-semibold">
                    <Link href="/hot-products" className="hover:text-primary transition-colors">
                      热门推荐
                    </Link>
                  </CardTitle>
                  <Badge variant="secondary" className="gap-1 bg-orange-100 text-orange-700 hover:bg-orange-100">
                    <Sparkles className="h-3 w-3" />
                    编辑精选
                  </Badge>
                </div>
                <CardDescription>精心挑选的热门产品</CardDescription>
              </div>
              {dataState === 'ready' && allProducts.length > 0 && (
                <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
                  <Link href="/hot-products" className="gap-1">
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
                ) : allProducts.length === 0 ? (
                  <div className="w-full flex-shrink-0">
                    <Card className="bg-muted/30">
                      <CardContent className="py-6 text-center">
                        <p className="text-muted-foreground text-sm">暂无热门商品，即将上线</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  allProducts.map((hotProduct) => {
                    const product = hotProduct.product
                    if (!product) return null

                    return (
                      <div key={hotProduct.id} className="flex-shrink-0 w-[calc((100%-16px)/2)] lg:w-[280px]">
                        <ProductCard
                          id={product.id}
                          name={product.name}
                          image={product.image_url || PLACEHOLDER_IMAGE}
                          originalPrice={product.price_original || 0}
                          currentPrice={product.price_current || 0}
                          badge="热门"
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
