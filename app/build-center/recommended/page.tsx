'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatPriceUSD } from '@/utils/price'
import { withLanguageQuery } from '@/utils/i18n/common'
import { Cpu, MonitorSpeaker, HardDrive, Zap, ArrowRight, Loader2 } from 'lucide-react'

// 装机方案数据类型
interface PcBuild {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  cover_image: string | null
  price: number
  price_current?: number | null
  price_original?: number | null
  order_index: number
  spec: Record<string, string> | null
}

// 配置清单字段映射
const SPEC_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  cpu: { label: 'CPU', icon: <Cpu className="h-4 w-4" /> },
  gpu: { label: '显卡', icon: <MonitorSpeaker className="h-4 w-4" /> },
  memory: { label: '内存', icon: <HardDrive className="h-4 w-4" /> },
  storage: { label: '存储', icon: <HardDrive className="h-4 w-4" /> },
}

export default function RecommendedBuildsPage() {
  const { language } = useI18n()
  const [builds, setBuilds] = useState<PcBuild[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const getDisplayPrice = (build: PcBuild) => {
    const current = build.price_current ?? build.price ?? 0
    const original = build.price_original ?? current
    return { current, original, discounted: original > current }
  }

  // 从数据库加载装机方案
  useEffect(() => {
    async function loadBuilds() {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(withLanguageQuery('/api/home/recommend-builds', language), {
          cache: 'no-store',
        })
        const result = await response.json()

        if (response.ok && result.data) {
          setBuilds(result.data)
        } else {
          setError(result.error || '加载失败')
        }
      } catch (err) {
        console.error('加载装机方案失败:', err)
        setError('加载失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    loadBuilds()
  }, [language])

  // 加载中
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  // 加载失败
  if (error) {
    return (
      <Card className="max-w-md mx-auto mt-8">
        <CardHeader>
          <CardTitle className="text-destructive">加载失败</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={() => window.location.reload()}>
            重新加载
          </Button>
        </CardFooter>
      </Card>
    )
  }

  // 无数据
  if (builds.length === 0) {
    return (
      <Card className="max-w-md mx-auto mt-8">
        <CardHeader className="text-center">
          <CardTitle>暂无配置方案</CardTitle>
          <CardDescription>管理员还未添加装机方案，请稍后再来</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* 方案列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {builds.map((build) => {
          const spec = build.spec || {}
          const mainSpecs = ['cpu', 'gpu', 'memory', 'storage']
            .filter(key => spec[key])
            .slice(0, 4)

          return (
            <Card key={build.id} className="flex flex-col overflow-hidden hover:shadow-lg transition-shadow">
              {/* 封面图片 */}
              {build.cover_image && (
                <div className="relative h-48 bg-muted">
                  <img
                    src={build.cover_image}
                    alt={build.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{build.title}</CardTitle>
                    {build.subtitle && (
                      <CardDescription>{build.subtitle}</CardDescription>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1 space-y-4">
                {/* 价格 */}
                {(() => {
                  const { current, original, discounted } = getDisplayPrice(build)
                  return (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-primary">{formatPriceUSD(current)}</span>
                      {discounted ? (
                        <span className="text-sm text-muted-foreground line-through">{formatPriceUSD(original)}</span>
                      ) : null}
                    </div>
                  )
                })()}

                {/* 主要配置 */}
                {mainSpecs.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-muted-foreground">主要配置</p>
                      <div className="grid grid-cols-1 gap-2">
                        {mainSpecs.map(key => {
                          const specInfo = SPEC_LABELS[key] || { label: key, icon: null }
                          return (
                            <div key={key} className="flex items-center gap-2 text-sm">
                              <span className="text-muted-foreground">{specInfo.icon}</span>
                              <span className="text-muted-foreground min-w-[40px]">{specInfo.label}</span>
                              <span className="font-medium truncate">{spec[key]}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* 描述 */}
                {build.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {build.description}
                  </p>
                )}
              </CardContent>

              <CardFooter className="pt-4">
                <Button asChild className="w-full">
                  <Link href={`/builds/${build.id}`}>
                    查看详情
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          )
        })}
      </div>

      {/* 底部提示 */}
      <div className="text-center pt-4">
        <p className="text-sm text-muted-foreground">
          所有价格以数据库为准，如有疑问请联系客服
        </p>
      </div>
    </div>
  )
}
