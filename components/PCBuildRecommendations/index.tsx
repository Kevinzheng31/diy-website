'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { withLanguageQuery } from '@/utils/i18n/common'

import { formatPriceUSD } from '@/utils/price'

// 推荐装机数据类型（从 API 返回）
interface RecommendBuild {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  cover_image: string | null
  price: number
  price_current?: number | null
  price_original?: number | null
  order_index: number
}

export default function PCBuildRecommendations() {
  const { language } = useI18n()
  const [builds, setBuilds] = useState<RecommendBuild[]>([])
  const [loading, setLoading] = useState(true)

  const getDisplayPrice = (build: RecommendBuild) => {
    const current = build.price_current ?? build.price ?? 0
    const original = build.price_original ?? current
    return { current, original, discounted: original > current }
  }

  // 从 API 加载装机推荐数据
  useEffect(() => {
    async function loadBuilds() {
      try {
        setLoading(true)
        const response = await fetch(withLanguageQuery('/api/home/recommend-builds', language), { cache: 'no-store' })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          setBuilds(result.data)
        } else {
          console.error('加载装机推荐失败:', result.error)
          setBuilds([])
        }
      } catch (error) {
        console.error('加载装机推荐失败:', error)
        setBuilds([])
      } finally {
        setLoading(false)
      }
    }

    loadBuilds()
  }, [language])

  return (
    <section className="py-12 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl">装机配置推荐</CardTitle>
            <CardDescription>专业团队为您推荐不同价位的装机方案</CardDescription>
          </CardHeader>
          <CardContent>
            {/* 配置卡片网格 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {loading ? (
                <>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="rounded-xl border bg-card overflow-hidden animate-pulse">
                      <div className="aspect-[4/3] bg-muted" />
                      <div className="p-5">
                        <div className="h-5 bg-muted rounded w-3/4 mb-3" />
                        <div className="h-4 bg-muted rounded w-full mb-2" />
                        <div className="h-4 bg-muted rounded w-2/3 mb-4" />
                        <div className="h-10 bg-muted rounded" />
                      </div>
                    </div>
                  ))}
                </>
              ) : builds.length === 0 ? (
                <div className="col-span-full">
                  <Card className="bg-muted/50">
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">暂无装机配置推荐</p>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                builds.map((build) => (
                  <Link
                    key={build.id}
                    href={`/builds/${build.id}`}
                    className="group block"
                  >
                    <Card className="h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                      {/* 封面图片 */}
                      <div className="relative aspect-[4/3] bg-muted overflow-hidden">
                        {build.cover_image ? (
                          <img
                            src={build.cover_image}
                            alt={build.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement
                              target.style.display = 'none'
                              const placeholder = target.parentElement?.querySelector('.placeholder')
                              if (placeholder) {
                                (placeholder as HTMLElement).style.display = 'flex'
                              }
                            }}
                          />
                        ) : null}
                        {/* 占位图 */}
                        <div 
                          className={`absolute inset-0 bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center ${build.cover_image ? 'hidden' : ''} placeholder`}
                        >
                          <svg className="w-16 h-16 text-primary-foreground opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                      </div>

                      {/* 内容区域 */}
                      <CardContent className="p-5">
                        {/* 标题 */}
                        <h3 className="font-semibold text-foreground line-clamp-1 mb-1 group-hover:text-primary transition-colors">
                          {build.title}
                        </h3>

                        {/* 使用场景 */}
                        {build.subtitle && (
                          <p className="text-xs text-muted-foreground mb-2 line-clamp-1">
                            {build.subtitle}
                          </p>
                        )}

                        {/* 价格 */}
                        {(() => {
                          const { current, original, discounted } = getDisplayPrice(build)
                          return (
                            <div className="mb-3 flex items-center gap-2">
                              <p className="text-lg font-bold text-primary">{formatPriceUSD(current)}</p>
                              {discounted ? (
                                <p className="text-xs text-muted-foreground line-through">{formatPriceUSD(original)}</p>
                              ) : null}
                            </div>
                          )
                        })()}

                        {/* 查看按钮 */}
                        <Button className="w-full" size="sm">
                          查看详情
                          <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </Button>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </div>

            {/* 底部提示 */}
            <div className="mt-8 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                配置价格仅供参考，实际价格可能因市场波动而变化
              </p>
              <Button variant="outline" asChild>
                <Link href="/build-center/recommended">
                  查看更多配置方案
                  <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
