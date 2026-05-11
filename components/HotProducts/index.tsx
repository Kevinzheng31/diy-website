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
import type { HotProduct } from '@/types/homeContent'

type DataState = 'loading' | 'ready' | 'error'

// 每页显示的完整卡片数量
const VISIBLE_COUNT = 4

/**
 * 热销产品组件
 * 用于首页展示热销产品列表
 * 
 * 轻分页（窗口滑动）实现：
 * - 默认显示 4 个完整商品卡片
 * - 有更多内容时，显示第 5 个商品的 30%-40% 宽度 + 渐变遮罩
 * - 左右箭头控制窗口滑动
 */
export default function HotProducts() {
  const { language } = useI18n()
  const [hotProducts, setHotProducts] = useState<HotProduct[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')
  // 轻分页状态：当前窗口起始索引
  const [pageIndex, setPageIndex] = useState(0)

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        setDataState('loading')
        setHotProducts([])
        
        const response = await fetch(withLanguageQuery('/api/home/hot-products', language), {
          cache: 'no-store'
        })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          const validProducts = result.data.filter((item: any) => item.product && item.product.id)
          // 不再做 slice，保留所有数据（API 已限制最多 8 条）
          setHotProducts(validProducts)
          setDataState('ready')
        } else {
          setHotProducts([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('加载热销产品失败:', error)
        setHotProducts([])
        setDataState('error')
      }
    }

    loadData()
  }, [language])

  // 计算分页相关值
  const totalItems = hotProducts.length
  const maxIndex = Math.max(0, totalItems - VISIBLE_COUNT) // 最大起始索引
  const hasMoreContent = totalItems > VISIBLE_COUNT // 是否有更多内容
  const canGoPrev = pageIndex > 0
  const canGoNext = pageIndex < maxIndex

  // 获取当前窗口内的商品（4个完整 + 可能的1个半露出）
  const windowStart = pageIndex
  const windowEnd = Math.min(pageIndex + VISIBLE_COUNT, totalItems)
  const visibleProducts = hotProducts.slice(windowStart, windowEnd)
  
  // 是否显示半露出的第5个商品
  const showPeekCard = hasMoreContent && pageIndex < maxIndex && hotProducts[windowEnd]

  // 翻页操作
  const goNext = () => setPageIndex(prev => Math.min(prev + 1, maxIndex))
  const goPrev = () => setPageIndex(prev => Math.max(prev - 1, 0))

  return (
    <section className="py-12 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-2xl">热销产品</CardTitle>
                  <Badge className="bg-orange-500 hover:bg-orange-600">
                    <svg className="h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" />
                    </svg>
                    热销
                  </Badge>
                </div>
                <CardDescription>最受欢迎的产品推荐</CardDescription>
              </div>
              {dataState === 'ready' && hotProducts.length > 0 && (
                <Button variant="outline" asChild>
                  <Link href="/hot-products">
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
            {/* 轻分页容器 */}
            <div className="relative">
              {/* 左箭头 - 仅在有更多内容且非第一页时显示 */}
              {hasMoreContent && canGoPrev && (
                <button
                  onClick={goPrev}
                  className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 rounded-full bg-background border shadow-md flex items-center justify-center hover:bg-muted transition-colors"
                  aria-label="上一页"
                >
                  <svg className="h-5 w-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              )}

              {/* 商品列表容器 */}
              <div className="overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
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
                  ) : dataState === 'ready' && hotProducts.length === 0 ? (
                    <div className="col-span-full">
                      <Card className="bg-muted/50">
                        <CardContent className="py-8 text-center">
                          <p className="text-muted-foreground">暂无热销商品，即将上线</p>
                        </CardContent>
                      </Card>
                    </div>
                  ) : (
                    visibleProducts.map((hotProduct) => {
                      const product = hotProduct.product
                      if (!product) return null

                      return (
                        <ProductCard
                          key={hotProduct.id}
                          id={product.id}
                          name={product.name}
                          image={product.image_url || ''}
                          originalPrice={product.price_original || 0}
                          currentPrice={product.price_current || 0}
                          badge="热销"
                          link={`/products/${product.id}`}
                          stock={product.stock || 0}
                          status={product.status || 'active'}
                        />
                      )
                    })
                  )}
                </div>
              </div>

              {/* 半露出的第5个商品 + 渐变遮罩（仅在 PC 端且有更多内容时显示） */}
              {showPeekCard && hotProducts[windowEnd] && (
                <div className="hidden lg:block absolute right-0 top-0 w-[35%] h-full pointer-events-none" style={{ transform: 'translateX(calc(100% + 24px))' }}>
                  <div className="relative h-full">
                    {/* 半露出的卡片 */}
                    <div className="w-full opacity-60">
                      <ProductCard
                        id={hotProducts[windowEnd].product!.id}
                        name={hotProducts[windowEnd].product!.name}
                        image={hotProducts[windowEnd].product!.image_url || PLACEHOLDER_IMAGE}
                        originalPrice={hotProducts[windowEnd].product!.price_original || 0}
                        currentPrice={hotProducts[windowEnd].product!.price_current || 0}
                        badge="热销"
                        link={`/products/${hotProducts[windowEnd].product!.id}`}
                        stock={hotProducts[windowEnd].product!.stock || 0}
                        status={hotProducts[windowEnd].product!.status || 'active'}
                      />
                    </div>
                    {/* 渐变遮罩：从透明到背景色 */}
                    <div 
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: 'linear-gradient(to right, transparent 0%, hsl(var(--card)) 70%)'
                      }}
                    />
                  </div>
                </div>
              )}

              {/* 右箭头 - 仅在有更多内容且非最后一页时显示 */}
              {hasMoreContent && canGoNext && (
                <button
                  onClick={goNext}
                  className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 rounded-full bg-background border shadow-md flex items-center justify-center hover:bg-muted transition-colors"
                  aria-label="下一页"
                >
                  <svg className="h-5 w-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )}
            </div>

            {/* 分页指示器（仅在有多页时显示） */}
            {hasMoreContent && dataState === 'ready' && (
              <div className="flex justify-center mt-4 gap-1.5">
                {Array.from({ length: maxIndex + 1 }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => setPageIndex(i)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      i === pageIndex ? 'bg-primary' : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
                    }`}
                    aria-label={`第 ${i + 1} 页`}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
