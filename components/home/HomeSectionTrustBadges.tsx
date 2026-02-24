'use client'

import type { HomeSectionProps } from '@/types/homeModule'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, Headphones, Truck, RotateCcw } from 'lucide-react'

/**
 * 平台保障项目
 * 文案严格按照要求更新：
 * - 正品保障：所有商品都经过检测和认证，正品保障
 * - 售后说明：二手/特价商品仅在产品本身存在问题时支持退款
 * - 文案不可夸张，不出现"无理由"
 */
const trustItems = [
  {
    id: 'authentic',
    title: '正品保障',
    description: '所有商品都经过检测和认证，正品保障',
    icon: ShieldCheck,
    iconColor: 'text-green-600',
    bgColor: 'bg-green-50',
  },
  {
    id: 'support',
    title: '专业客服',
    description: '技术团队在线解答，配置咨询一对一服务',
    icon: Headphones,
    iconColor: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  {
    id: 'shipping',
    title: '快速发货',
    description: '下单后 24 小时内发货，全国配送',
    icon: Truck,
    iconColor: 'text-orange-600',
    bgColor: 'bg-orange-50',
  },
  {
    id: 'aftersales',
    title: '售后说明',
    description: '二手/特价商品仅在产品本身存在问题时支持退款',
    icon: RotateCcw,
    iconColor: 'text-purple-600',
    bgColor: 'bg-purple-50',
  },
]

interface HomeSectionTrustBadgesProps extends HomeSectionProps {}

/**
 * 平台保障模块
 */
export default function HomeSectionTrustBadges({ enabled = true, className }: HomeSectionTrustBadgesProps) {
  // 如果模块被禁用，不渲染
  if (!enabled) return null

  return (
    <section className={`py-8 bg-background ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center pb-3">
            <CardTitle className="text-xl font-semibold">平台保障</CardTitle>
            <CardDescription className="text-sm">我们承诺为您提供可靠的购物体验</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {trustItems.map((item) => {
                const IconComponent = item.icon
                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/20 hover:bg-muted/30 transition-colors"
                  >
                    {/* 图标 */}
                    <div className={`w-11 h-11 rounded-full ${item.bgColor} flex items-center justify-center mb-3`}>
                      <IconComponent className={`h-5 w-5 ${item.iconColor}`} />
                    </div>

                    {/* 标题 */}
                    <h3 className="font-medium text-foreground text-sm mb-1">
                      {item.title}
                    </h3>

                    {/* 描述 */}
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
