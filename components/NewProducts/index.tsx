'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { withLanguageQuery } from '@/utils/i18n/common'
import type { NewProduct } from '@/types/homeContent'

type DataState = 'loading' | 'ready' | 'error'

/**
 * 新品上市组件
 * 用于首页展示新品上市列表
 */
export default function NewProducts() {
  const { language } = useI18n()
  const [newProducts, setNewProducts] = useState<NewProduct[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        setDataState('loading')
        setNewProducts([])
        
        const response = await fetch(withLanguageQuery('/api/home/new-products', language), {
          cache: 'no-store'
        })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          setNewProducts(result.data)
          setDataState('ready')
        } else {
          setNewProducts([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('加载新品上市失败:', error)
        setNewProducts([])
        setDataState('error')
      }
    }

    loadData()
  }, [language])

  return (
    <section className="py-12 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-2xl">新品上市</CardTitle>
                  <Badge className="bg-green-500 hover:bg-green-600">
                    <svg className="h-3 w-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    新品
                  </Badge>
                </div>
                <CardDescription>最新上架的产品推荐</CardDescription>
              </div>
              {dataState === 'ready' && newProducts.length > 0 && (
                <Button variant="outline" asChild>
                  <Link href="/deals?from=new">
                    查看更多
                    <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </Button>
              )}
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
              ) : dataState === 'ready' && newProducts.length === 0 ? (
                <div className="col-span-full">
                  <Card className="bg-muted/50">
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">暂无新品，即将上线</p>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                newProducts.map((newProduct) => {
                  const product = newProduct.product
                  if (!product) return null

                  return (
                    <ProductCard
                      key={newProduct.id}
                      id={product.id}
                      name={product.name}
                      image={product.image_url || PLACEHOLDER_IMAGE}
                      originalPrice={product.price_original || 0}
                      currentPrice={product.price_current || 0}
                      badge="新品"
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
