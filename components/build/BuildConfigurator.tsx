'use client'

import { useEffect, useRef, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BuildConfig, calculateTotalPrice, type BuildMode } from '@/types/buildConfig'
import { PartType } from '@/data/parts'
import { CompatibilityResult } from '@/core/compatibility'
import { formatPriceUSD } from '@/utils/price'
import { ShoppingCart, CreditCard, Save, AlertCircle, CheckCircle2, Settings2, Check } from 'lucide-react'

export const BUILD_SUMMARY_SECTION_ID = 'build-summary-section'

interface BuildConfiguratorProps {
  buildConfig: BuildConfig
  compatibilityResults: CompatibilityResult[]
  buildMode: BuildMode
  onSaveConfig: () => void
  onAddToCart: () => void
  onBuyNow: () => void
  onContinueAdjust: () => void
  onSelectPlan: () => void
}

const partTypes: PartType[] = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'case']

export default function BuildConfigurator({
  buildConfig,
  compatibilityResults,
  buildMode,
  onSaveConfig,
  onAddToCart,
  onBuyNow,
  onContinueAdjust,
  onSelectPlan
}: BuildConfiguratorProps) {
  // STEP 1: 确认页面是否存在多个 BuildConfigurator 实例
  useEffect(() => {
    console.log('[DEBUG] BuildConfigurator mounted')
    return () => console.log('[DEBUG] BuildConfigurator unmounted')
  }, [])

  // STEP 2: 确认当前按钮实例是否收到 props
  console.log('onContinueAdjust:', onContinueAdjust)
  console.log('onSelectPlan:', onSelectPlan)

  const totalPrice = calculateTotalPrice(buildConfig)
  const summaryRef = useRef<HTMLDivElement>(null)
  
  // 价格动画状态
  const [displayPrice, setDisplayPrice] = useState(totalPrice)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (displayPrice !== totalPrice) {
      setIsAnimating(true)
      const timer = setTimeout(() => {
        setDisplayPrice(totalPrice)
        setIsAnimating(false)
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [totalPrice, displayPrice])
  
  // 计算已选配件数量
  const selectedCount = partTypes.filter(type => buildConfig[type] !== null).length
  const totalCount = partTypes.length

  // 判断兼容性状态
  const hasCritical = compatibilityResults.some(r => r.level === 'critical')
  const hasWarning = compatibilityResults.some(r => r.level === 'warning')

  // 判断是否可以购买（至少选择了一个配件）
  const canPurchase = selectedCount > 0

  // 判断配置是否完整
  const isComplete = selectedCount === totalCount

  const isReplaceMode = buildMode === 'replace'

  return (
    <div id={BUILD_SUMMARY_SECTION_ID} ref={summaryRef}>
    {/* top-[88px] = header 72px + 16px 呼吸空间，避免与 Header 重叠 */}
    <Card className="sticky top-[88px] z-10 shadow-md">
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* 左侧：价格和状态 */}
          <div className="flex items-center gap-6">
            {/* 总价 */}
            <div>
              <p className="text-sm text-muted-foreground mb-0.5">预估总价</p>
              <p className={`text-3xl font-bold tracking-tight transition-all duration-200 ${
                isAnimating ? 'scale-105 text-primary' : ''
              }`}>
                {formatPriceUSD(displayPrice)}
              </p>
            </div>

            {/* 状态指示器 */}
            <div className="flex flex-col gap-1.5">
              {isReplaceMode && (
                <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 justify-center">
                  <Settings2 className="h-3 w-3 mr-1" />
                  替换模式
                </Badge>
              )}
              {/* 配件数量 */}
              <Badge variant="secondary" className="justify-center">
                已选 {selectedCount}/{totalCount} 件配件
              </Badge>
              
              {/* 兼容性状态 */}
              {hasCritical ? (
                <Badge variant="destructive" className="justify-center">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  存在兼容问题
                </Badge>
              ) : hasWarning ? (
                <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 justify-center">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  需要注意
                </Badge>
              ) : isComplete ? (
                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 justify-center">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  配置完整
                </Badge>
              ) : (
                <Badge variant="outline" className="justify-center text-muted-foreground">
                  配置中...
                </Badge>
              )}
            </div>
          </div>

          {/* 右侧：操作按钮（Replace Mode 与 Edit Mode 完全隔离） */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {isReplaceMode ? (
              <>
                <Button
                  size="sm"
                  onClick={() => {
                    console.log('BUTTON CLICKED: 选择方案')
                    onSelectPlan()
                  }}
                  disabled={!canPurchase}
                  className="flex-1 sm:flex-none"
                >
                  <Check className="h-4 w-4 mr-1.5" />
                  选择方案
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onSaveConfig}
                  className="flex-1 sm:flex-none"
                >
                  <Save className="h-4 w-4 mr-1.5" />
                  保存配置
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    console.log('BUTTON CLICKED: 继续调整')
                    onContinueAdjust()
                  }}
                  className="flex-1 sm:flex-none"
                >
                  <Settings2 className="h-4 w-4 mr-1.5" />
                  继续调整
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onAddToCart}
                  disabled={!canPurchase}
                  className="flex-1 sm:flex-none"
                >
                  <ShoppingCart className="h-4 w-4 mr-1.5" />
                  加入购物车
                </Button>
                <Button
                  size="sm"
                  onClick={onBuyNow}
                  disabled={!canPurchase}
                  className="flex-1 sm:flex-none"
                >
                  <CreditCard className="h-4 w-4 mr-1.5" />
                  立即购买
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
    </div>
  )
}
