'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { BuildConfig, getPartTypeName, calculateTotalPrice } from '@/types/buildConfig'
import { PartType } from '@/data/parts'
import { formatPriceUSD } from '@/utils/price'

interface BuildPriceBreakdownProps {
  buildConfig: BuildConfig
}

const partTypes: PartType[] = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'case']

// 不同配件类型的颜色
const partColors: Record<PartType, string> = {
  cpu: 'bg-blue-500',
  gpu: 'bg-purple-500',
  motherboard: 'bg-green-500',
  memory: 'bg-yellow-500',
  storage: 'bg-orange-500',
  psu: 'bg-red-500',
  case: 'bg-cyan-500'
}

export default function BuildPriceBreakdown({ buildConfig }: BuildPriceBreakdownProps) {
  const totalPrice = calculateTotalPrice(buildConfig)
  
  // 计算每个配件的价格和占比
  const breakdown = partTypes
    .map(type => {
      const part = buildConfig[type]
      const price = part?.price || 0
      const percentage = totalPrice > 0 ? (price / totalPrice) * 100 : 0
      return {
        type,
        name: getPartTypeName(type),
        price,
        percentage,
        color: partColors[type]
      }
    })
    .filter(item => item.price > 0)  // 只显示已选择的配件

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">价格构成</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {breakdown.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            暂无已选配件
          </p>
        ) : (
          <>
            {breakdown.map(item => (
              <div key={item.type} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{item.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{formatPriceUSD(item.price)}</span>
                    <span className="text-xs text-muted-foreground w-10 text-right">
                      {item.percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>
                <Progress 
                  value={item.percentage} 
                  className="h-1.5"
                  indicatorClassName={item.color}
                />
              </div>
            ))}
            
            {/* 总价 */}
            <div className="pt-3 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">总计</span>
                <span className="text-lg font-bold text-primary">
                  {formatPriceUSD(totalPrice)}
                </span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
