'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, Headphones, Truck, RotateCcw } from 'lucide-react'

// 平台保障项目
const trustItems = [
  {
    id: 'authentic',
    title: '正品保障',
    description: '所有商品均经过检测与认证，提供正品保障',
    icon: ShieldCheck,
    iconColor: 'text-green-500',
    bgColor: 'bg-green-50',
  },
  {
    id: 'support',
    title: '专业客服',
    description: '技术团队在线解答，配置咨询一对一服务',
    icon: Headphones,
    iconColor: 'text-blue-500',
    bgColor: 'bg-blue-50',
  },
  {
    id: 'shipping',
    title: '快速发货',
    description: '下单后 24 小时内发货，全国配送',
    icon: Truck,
    iconColor: 'text-orange-500',
    bgColor: 'bg-orange-50',
  },
  {
    id: 'aftersales',
    title: '售后说明',
    description: '全新商品按平台标准售后；二手/特价商品仅在存在质量问题时支持退款',
    icon: RotateCcw,
    iconColor: 'text-purple-500',
    bgColor: 'bg-purple-50',
  },
]

export default function TrustSection() {
  return (
    <section className="py-12 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl">平台保障</CardTitle>
            <CardDescription>我们承诺为您提供可靠的购物体验</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustItems.map((item) => {
                const IconComponent = item.icon
                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center text-center p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    {/* 图标 */}
                    <div className={`w-14 h-14 rounded-full ${item.bgColor} flex items-center justify-center mb-4`}>
                      <IconComponent className={`h-7 w-7 ${item.iconColor}`} />
                    </div>

                    {/* 标题 */}
                    <h3 className="font-semibold text-foreground mb-2">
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
