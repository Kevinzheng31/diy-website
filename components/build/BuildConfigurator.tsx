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
  // STEP 1: 纭椤甸潰鏄惁瀛樺湪澶氫釜 BuildConfigurator 瀹炰緥
  useEffect(() => {
    console.log('[DEBUG] BuildConfigurator mounted')
    return () => console.log('[DEBUG] BuildConfigurator unmounted')
  }, [])

  // STEP 2: 纭褰撳墠鎸夐挳瀹炰緥鏄惁鏀跺埌 props
  console.log('onContinueAdjust:', onContinueAdjust)
  console.log('onSelectPlan:', onSelectPlan)

  const totalPrice = calculateTotalPrice(buildConfig)
  const summaryRef = useRef<HTMLDivElement>(null)
  
  // 浠锋牸鍔ㄧ敾鐘舵€?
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
  
  // 璁＄畻宸查€夐厤浠舵暟閲?
  const selectedCount = partTypes.filter(type => buildConfig[type] !== null).length
  const totalCount = partTypes.length

  // 鍒ゆ柇鍏煎鎬х姸鎬?
  const hasCritical = compatibilityResults.some(r => r.level === 'critical')
  const hasWarning = compatibilityResults.some(r => r.level === 'warning')

  // 鍒ゆ柇鏄惁鍙互璐拱锛堣嚦灏戦€夋嫨浜嗕竴涓厤浠讹級
  const canPurchase = selectedCount > 0

  // 鍒ゆ柇閰嶇疆鏄惁瀹屾暣
  const isComplete = selectedCount === totalCount

  const isReplaceMode = buildMode === 'replace'

  return (
    <div id={BUILD_SUMMARY_SECTION_ID} ref={summaryRef}>
    {/* top-[88px] = header 72px + 16px 鍛煎惛绌洪棿锛岄伩鍏嶄笌 Header 閲嶅彔 */}
    <Card className="sticky top-[88px] z-10 border-white/70 bg-white/88 shadow-[0_18px_40px_rgba(15,23,42,0.12)] backdrop-blur-sm">
      <CardContent className="p-5">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          {/* 宸︿晶锛氫环鏍煎拰鐘舵€?*/}
          <div className="flex items-center gap-6">
            {/* 鎬讳环 */}
            <div>
              <p className="text-sm text-muted-foreground mb-0.5">棰勪及鎬讳环</p>
              <p className={`text-3xl font-bold tracking-tight transition-all duration-300 ${
                isAnimating ? 'scale-105 text-primary' : ''
              }`}>
                {formatPriceUSD(displayPrice)}
              </p>
            </div>

            {/* 鐘舵€佹寚绀哄櫒 */}
            <div className="flex flex-col gap-1.5">
              {isReplaceMode && (
                <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 justify-center">
                  <Settings2 className="h-3 w-3 mr-1" />
                  鏇挎崲妯″紡
                </Badge>
              )}
              {/* 閰嶄欢鏁伴噺 */}
              <Badge variant="secondary" className="justify-center">
                宸查€?{selectedCount}/{totalCount} 浠堕厤浠?
              </Badge>
              
              {/* 鍏煎鎬х姸鎬?*/}
              {hasCritical ? (
                <Badge variant="destructive" className="justify-center">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  瀛樺湪鍏煎闂
                </Badge>
              ) : hasWarning ? (
                <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 justify-center">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  闇€瑕佹敞鎰?
                </Badge>
              ) : isComplete ? (
                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 justify-center">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  閰嶇疆瀹屾暣
                </Badge>
              ) : (
                <Badge variant="outline" className="justify-center text-muted-foreground">
                  閰嶇疆涓?..
                </Badge>
              )}
            </div>
          </div>

          {/* 鍙充晶锛氭搷浣滄寜閽紙Replace Mode 涓?Edit Mode 瀹屽叏闅旂锛?*/}
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {isReplaceMode ? (
              <>
                <Button
                  size="sm"
                  onClick={() => {
                    console.log('BUTTON CLICKED: 閫夋嫨鏂规')
                    onSelectPlan()
                  }}
                  disabled={!canPurchase}
                  className="flex-1 sm:flex-none"
                >
                  <Check className="h-4 w-4 mr-1.5" />
                  閫夋嫨鏂规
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
                  淇濆瓨閰嶇疆
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    console.log('BUTTON CLICKED: 缁х画璋冩暣')
                    onContinueAdjust()
                  }}
                  className="flex-1 sm:flex-none"
                >
                  <Settings2 className="h-4 w-4 mr-1.5" />
                  缁х画璋冩暣
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onAddToCart}
                  disabled={!canPurchase}
                  className="flex-1 sm:flex-none"
                >
                  <ShoppingCart className="h-4 w-4 mr-1.5" />
                  鍔犲叆璐墿杞?
                </Button>
                <Button
                  size="sm"
                  onClick={onBuyNow}
                  disabled={!canPurchase}
                  className="flex-1 sm:flex-none"
                >
                  <CreditCard className="h-4 w-4 mr-1.5" />
                  绔嬪嵆璐拱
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

