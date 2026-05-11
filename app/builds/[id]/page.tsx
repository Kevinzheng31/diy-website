'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ActionButton } from '@/components/ui/action-button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatPriceUSD } from '@/utils/price'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { buildIdToCartId } from '@/utils/buildCartMapping'
import { withLanguageQuery } from '@/utils/i18n/common'
import {
  ArrowLeft,
  ShoppingCart,
  Zap,
  Cpu,
  MonitorSpeaker,
  HardDrive,
  CircuitBoard,
  Fan,
  Box,
  Loader2,
  Check,
} from 'lucide-react'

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
const SPEC_CONFIG: Record<string, { label: string; icon: React.ReactNode }> = {
  cpu: { label: 'CPU', icon: <Cpu className="h-5 w-5" /> },
  gpu: { label: '显卡', icon: <MonitorSpeaker className="h-5 w-5" /> },
  motherboard: { label: '主板', icon: <CircuitBoard className="h-5 w-5" /> },
  memory: { label: '内存', icon: <HardDrive className="h-5 w-5" /> },
  storage: { label: '存储', icon: <HardDrive className="h-5 w-5" /> },
  psu: { label: '电源', icon: <Zap className="h-5 w-5" /> },
  cooler: { label: '散热器', icon: <Fan className="h-5 w-5" /> },
  case: { label: '机箱', icon: <Box className="h-5 w-5" /> },
  case_fans: { label: '风扇', icon: <Fan className="h-5 w-5" /> },
}

// 配件排序顺序
const SPEC_ORDER = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'cooler', 'case', 'case_fans']

export default function BuildDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { language } = useI18n()
  const buildId = params.id as string
  const { addToCart, isHydrated } = useCart()
  const requireAuth = useRequireAuth()

  const [build, setBuild] = useState<PcBuild | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showToast, setShowToast] = useState(false)

  // 从数据库加载方案详情
  useEffect(() => {
    async function loadBuild() {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(withLanguageQuery(`/api/home/recommend-builds/${buildId}`, language), {
          cache: 'no-store',
        })
        const result = await response.json()

        if (response.ok && result.data) {
          // 处理 spec 字段
          let processedSpec = result.data.spec
          if (typeof processedSpec === 'string') {
            try {
              processedSpec = JSON.parse(processedSpec)
            } catch {
              processedSpec = {}
            }
          }
          if (!processedSpec || typeof processedSpec !== 'object' || Array.isArray(processedSpec)) {
            processedSpec = {}
          }

          setBuild({
            ...result.data,
            spec: processedSpec,
          })
        } else {
          setError('配置方案不存在')
        }
      } catch (err) {
        console.error('加载详情失败:', err)
        setError('加载失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    if (buildId) {
      loadBuild()
    }
  }, [buildId, language])

  // Toast 自动消失
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 2000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  // 加入购物车
  const handleAddToCart = () => {
    if (!build) return
    requireAuth(() => {
      try {
        const cartId = buildIdToCartId(build.id)
        const spec = build.spec || {}

        // 构建 display 快照
        const display = {
          name: build.title,
          image_url: build.cover_image || undefined,
          specs: {
            cpu: spec.cpu,
            gpu: spec.gpu,
            memory: spec.memory,
          },
          source_label: '推荐配置',
        }

        // 添加到购物车（使用数据库价格）
        const currentPrice = build.price_current ?? build.price
        addToCart('build', cartId, currentPrice, display)
        setShowToast(true)
      } catch (error) {
        console.error('加入购物车失败:', error)
      }
    })
  }

  // 立即购买
  const handleBuyNow = () => {
    if (!build) return
    requireAuth(() => {
      try {
        const cartId = buildIdToCartId(build.id)
        const spec = build.spec || {}

        const display = {
          name: build.title,
          image_url: build.cover_image || undefined,
          specs: {
            cpu: spec.cpu,
            gpu: spec.gpu,
            memory: spec.memory,
          },
          source_label: '推荐配置',
        }

        const currentPrice = build.price_current ?? build.price
        addToCart('build', cartId, currentPrice, display)
        setTimeout(() => router.push('/checkout'), 100)
      } catch (error) {
        console.error('立即购买失败:', error)
      }
    })
  }

  // 加载中
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-muted-foreground">加载中...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 错误或不存在
  if (error || !build) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-destructive">配置不存在</CardTitle>
                <CardDescription>抱歉，找不到该配置方案</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center gap-4">
                <Button variant="outline" asChild>
                  <Link href="/">返回首页</Link>
                </Button>
                <Button asChild>
                  <Link href="/build-center/recommended">返回列表</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  const spec = build.spec || {}
  const currentPrice = build.price_current ?? build.price
  const originalPrice = build.price_original ?? currentPrice
  const hasDiscount = originalPrice > currentPrice
  const specEntries = SPEC_ORDER
    .filter(key => spec[key] && spec[key].trim())
    .map(key => ({
      key,
      value: spec[key],
      ...SPEC_CONFIG[key],
    }))

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* 返回按钮 */}
          <Button variant="ghost" asChild className="mb-4">
            <Link href="/build-center/recommended">
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回装机中心
            </Link>
          </Button>

          {/* 头部卡片 */}
          <Card>
            <div className="md:flex">
              {/* 封面图片 */}
              <div className="md:w-1/2">
                <div className="relative h-64 md:h-full min-h-[256px] bg-muted">
                  {build.cover_image ? (
                    <img
                      src={build.cover_image}
                      alt={build.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                      <Cpu className="h-16 w-16 text-primary/20" />
                    </div>
                  )}
                </div>
              </div>

              {/* 基本信息 */}
              <div className="md:w-1/2">
                <CardHeader>
                  <CardTitle className="text-2xl">{build.title}</CardTitle>
                  {build.subtitle && (
                    <CardDescription className="text-base">{build.subtitle}</CardDescription>
                  )}
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* 价格 */}
                  <div className="p-4 bg-primary/5 rounded-lg border">
                    <p className="text-sm text-muted-foreground mb-1">方案价格</p>
                    <p className="text-3xl font-bold text-primary">{formatPriceUSD(currentPrice)}</p>
                    {hasDiscount ? (
                      <p className="mt-1 text-sm text-muted-foreground line-through">
                        {formatPriceUSD(originalPrice)}
                      </p>
                    ) : null}
                  </div>

                  {/* 描述 */}
                  {build.description && (
                    <div>
                      <h3 className="font-semibold mb-2">配置说明</h3>
                      <p className="text-muted-foreground leading-relaxed">
                        {build.description}
                      </p>
                    </div>
                  )}

                  {/* 操作按钮 */}
                  {isHydrated && (
                    <div className="flex gap-4 pt-2">
                      <div className="flex-1 relative">
                        <ActionButton
                          variant="secondary"
                          className="w-full"
                          onClick={handleAddToCart}
                        >
                          <ShoppingCart className="h-4 w-4 mr-2" />
                          加入购物车
                        </ActionButton>
                        {showToast && (
                          <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-green-500 text-white px-3 py-1.5 rounded-md text-sm whitespace-nowrap flex items-center gap-1 shadow-lg">
                            <Check className="h-4 w-4" />
                            已加入
                          </span>
                        )}
                      </div>
                      <ActionButton
                        variant="primary"
                        className="flex-1"
                        onClick={handleBuyNow}
                      >
                        <Zap className="h-4 w-4 mr-2" />
                        立即购买
                      </ActionButton>
                    </div>
                  )}
                </CardContent>
              </div>
            </div>
          </Card>

          {/* 配置清单 */}
          <Card>
            <CardHeader>
              <CardTitle>配置清单</CardTitle>
              <CardDescription>完整的硬件配置详情</CardDescription>
            </CardHeader>
            <CardContent>
              {specEntries.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {specEntries.map(({ key, value, label, icon }) => (
                    <div
                      key={key}
                      className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg border"
                    >
                      <div className="flex-shrink-0 w-10 h-10 bg-background rounded-lg flex items-center justify-center text-muted-foreground">
                        {icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-muted-foreground">{label}</p>
                        <p className="font-medium truncate">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>配置清单暂未填写</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 底部导航 */}
          <div className="flex justify-between gap-4">
            <Button variant="outline" asChild>
              <Link href="/build-center/recommended">
                <ArrowLeft className="h-4 w-4 mr-2" />
                返回列表
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">返回首页</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
