'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tag, Percent, Package, ShieldCheck } from 'lucide-react'

interface DealsSummaryData {
  totalDeals: number
  averageDiscount: number
  lowStockCount: number
  soldToday?: number  // 已废弃，不再使用
}

interface DealsSummaryPanelProps {
  data: DealsSummaryData
  loading?: boolean
}

export default function DealsSummaryPanel({ data, loading }: DealsSummaryPanelProps) {
  const summaryItems = [
    {
      title: '今日特惠',
      value: data.totalDeals,
      suffix: '件',
      icon: Tag,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      description: '可选购商品',
    },
    {
      title: '平均折扣',
      value: data.averageDiscount,
      prefix: '-',
      suffix: '%',
      icon: Percent,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      description: '全场优惠力度',
    },
    {
      title: '即将售罄',
      value: data.lowStockCount,
      suffix: '件',
      icon: Package,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      description: '库存 ≤ 5 件',
    },
    {
      title: '成色与售后',
      value: null,  // 非数字卡片
      icon: ShieldCheck,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      isInfoCard: true,  // 标记为信息卡片
      description: '7天问题退换',
    },
  ]

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="h-4 w-20 bg-muted rounded" />
              <div className="h-8 w-8 bg-muted rounded" />
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-muted rounded mb-1" />
              <div className="h-3 w-24 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {summaryItems.map((item) => {
        const Icon = item.icon
        const isInfoCard = 'isInfoCard' in item && item.isInfoCard
        
        return (
          <Card key={item.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.title}
              </CardTitle>
              <div className={`p-2 rounded-md ${item.bgColor}`}>
                <Icon className={`h-4 w-4 ${item.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              {isInfoCard ? (
                // 成色与售后保障信息卡片
                <>
                  <div className="text-sm font-medium text-foreground">
                    品质保障
                  </div>
                  <ul className="text-xs text-muted-foreground mt-1 space-y-0.5">
                    <li>• 人工检测</li>
                    <li>• 明确标注成色</li>
                    <li>• {item.description}</li>
                  </ul>
                </>
              ) : (
                // 数字统计卡片
                <>
                  <div className="text-2xl font-bold">
                    {'prefix' in item && item.prefix}{item.value}{'suffix' in item && item.suffix}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {item.description}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
