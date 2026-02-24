'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Briefcase, Gamepad2, Palette, Coins } from 'lucide-react'

// 固定 4 个场景（不允许增减）
const scenes = [
  {
    id: 'office',
    title: '办公 / 学习',
    description: '日常办公、文档处理、在线学习',
    icon: Briefcase,
    href: '/products?scene=office',
    iconColor: 'text-slate-600',
    bgGradient: 'from-slate-100 to-slate-50',
  },
  {
    id: 'gaming',
    title: '游戏 / 电竞',
    description: '流畅游戏体验，高帧率竞技',
    icon: Gamepad2,
    href: '/products?scene=gaming',
    iconColor: 'text-red-500',
    bgGradient: 'from-red-100 to-red-50',
  },
  {
    id: 'creator',
    title: '设计 / 创作',
    description: '视频剪辑、3D 建模、图像处理',
    icon: Palette,
    href: '/products?scene=creator',
    iconColor: 'text-violet-500',
    bgGradient: 'from-violet-100 to-violet-50',
  },
  {
    id: 'value',
    title: '性价比首选',
    description: '预算有限，追求最优配置',
    icon: Coins,
    href: '/products?scene=value',
    iconColor: 'text-amber-500',
    bgGradient: 'from-amber-100 to-amber-50',
  },
]

export default function SceneRecommendations() {
  return (
    <section className="py-12 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section 标题 */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">不知道买什么？</h2>
          <p className="text-muted-foreground">根据你的使用场景，找到合适的配置</p>
        </div>

        {/* 4 个场景卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {scenes.map((scene) => {
            const IconComponent = scene.icon
            return (
              <Card 
                key={scene.id} 
                className={`group hover:shadow-lg transition-all duration-300 overflow-hidden`}
              >
                {/* 渐变背景头部 */}
                <div className={`h-24 bg-gradient-to-br ${scene.bgGradient} flex items-center justify-center`}>
                  <div className="w-14 h-14 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center shadow-sm">
                    <IconComponent className={`h-7 w-7 ${scene.iconColor}`} />
                  </div>
                </div>
                
                <CardHeader className="pb-2 pt-4">
                  <CardTitle className="text-lg text-center">{scene.title}</CardTitle>
                </CardHeader>
                
                <CardContent className="pt-0 text-center">
                  <CardDescription className="text-sm mb-4 min-h-[40px]">
                    {scene.description}
                  </CardDescription>
                  <Button asChild variant="ghost" size="sm" className="text-primary hover:text-primary hover:bg-primary/10">
                    <Link href={scene.href}>
                      查看推荐 →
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
