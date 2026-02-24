'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Zap, Wrench, Monitor, Tag } from 'lucide-react'

// 固定 4 个核心入口（不允许增减）
const coreEntries = [
  {
    id: 'deals',
    title: '超级特惠',
    subtitle: '限时折扣，精选好物低价抢购',
    icon: Zap,
    href: '/deals',
    iconColor: 'text-orange-500',
    bgColor: 'bg-orange-50',
  },
  {
    id: 'build',
    title: '装机中心',
    subtitle: '自选配件，一站式配置方案',
    icon: Wrench,
    href: '/build-center',
    iconColor: 'text-blue-500',
    bgColor: 'bg-blue-50',
  },
  {
    id: 'prebuilt',
    title: '整机推荐',
    subtitle: '官方精选，开箱即用整机',
    icon: Monitor,
    href: '/builds',
    iconColor: 'text-green-500',
    bgColor: 'bg-green-50',
  },
  {
    id: 'used',
    title: '二手 / 清仓',
    subtitle: '验机保障，超值二手与清仓',
    icon: Tag,
    href: '/deals?type=used',
    iconColor: 'text-purple-500',
    bgColor: 'bg-purple-50',
  },
]

export default function CoreEntryCards() {
  return (
    <section className="py-12 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section 标题 */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">快速入口</h2>
          <p className="text-muted-foreground">选择你需要的服务，开始探索</p>
        </div>

        {/* 4 个入口卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {coreEntries.map((entry) => {
            const IconComponent = entry.icon
            return (
              <Card 
                key={entry.id} 
                className="group hover:shadow-lg transition-all duration-300 hover:border-primary/50"
              >
                <CardHeader className="pb-3">
                  <div className={`w-12 h-12 rounded-lg ${entry.bgColor} flex items-center justify-center mb-3`}>
                    <IconComponent className={`h-6 w-6 ${entry.iconColor}`} />
                  </div>
                  <CardTitle className="text-lg">{entry.title}</CardTitle>
                  <CardDescription className="text-sm">
                    {entry.subtitle}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Link href={entry.href}>
                      立即前往
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
