'use client'

import { Card, CardContent } from '@/components/ui/card'
import { ShieldCheck, RotateCcw, CheckCircle } from 'lucide-react'

export default function DealsTrustBadges() {
  const badges = [
    {
      icon: ShieldCheck,
      title: '正品保障',
      description: '所有商品均为正品，假一赔十',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      icon: RotateCcw,
      title: '7天无理由',
      description: '不满意可退，无忧购物',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      icon: CheckCircle,
      title: '专业检测',
      description: '二手商品均经过专业检测',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {badges.map((badge) => {
        const Icon = badge.icon
        return (
          <Card key={badge.title} className="border-dashed">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`p-3 rounded-full ${badge.bgColor}`}>
                <Icon className={`h-6 w-6 ${badge.color}`} />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{badge.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {badge.description}
                </p>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
