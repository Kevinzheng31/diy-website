'use client'

import Link from 'next/link'
import type { HomeSectionProps } from '@/types/homeModule'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Briefcase, Gamepad2, Palette, Coins, ArrowRight, type LucideIcon } from 'lucide-react'

/**
 * 场景配置类型
 */
interface SceneConfig {
  id: string
  title: string
  buildLevel: string
  buildCategory: string
  description: string
  icon: LucideIcon
  href: string
  iconColor: string
  bgColor: string
}

/**
 * 场景与配置级别的映射关系（核心约定，不允许混用）
 * 
 * - 办公 / 学习 → 入门级整机配置（entry-build）
 * - 性价比首选 → 主流级整机配置（mid-build）
 * - 游戏 / 电竞 → 高端整机配置（high-build）
 * - 设计 / 创作 → 旗舰级整机配置（ultimate-build）
 */
const scenes = [
  {
    id: 'office',
    title: '办公 / 学习',
    buildLevel: '入门级配置',
    buildCategory: 'entry-build',
    description: '日常办公、文档处理、在线学习',
    icon: Briefcase,
    href: '/products?scenario=office',
    iconColor: 'text-muted-foreground',
    bgColor: 'bg-muted/50',
  },
  {
    id: 'value',
    title: '性价比首选',
    buildLevel: '主流级配置',
    buildCategory: 'mid-build',
    description: '预算有限，追求最优配置',
    icon: Coins,
    href: '/products?scenario=value',
    iconColor: 'text-muted-foreground',
    bgColor: 'bg-muted/50',
  },
  {
    id: 'gaming',
    title: '游戏 / 电竞',
    buildLevel: '高端级配置',
    buildCategory: 'high-build',
    description: '流畅游戏体验，高帧率竞技',
    icon: Gamepad2,
    href: '/products?scenario=gaming',
    iconColor: 'text-muted-foreground',
    bgColor: 'bg-muted/50',
  },
  {
    id: 'creator',
    title: '设计 / 创作',
    buildLevel: '旗舰级配置',
    buildCategory: 'ultimate-build',
    description: '视频剪辑、3D 建模、图像处理',
    icon: Palette,
    href: '/products?scenario=creator',
    iconColor: 'text-muted-foreground',
    bgColor: 'bg-muted/50',
  },
]

interface HomeSectionSceneGuideProps extends HomeSectionProps {}

/**
 * 场景导购模块
 * 作为"辅助决策区"
 * 弱化颜色，避免喧宾夺主
 */
export default function HomeSectionSceneGuide({ enabled = true, className }: HomeSectionSceneGuideProps) {
  // 如果模块被禁用，不渲染
  if (!enabled) return null

  return (
    <section className={`py-8 bg-muted/20 ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section 标题 */}
        <div className="text-center mb-6">
          <h2 className="text-xl font-semibold text-foreground mb-1">不知道买什么？</h2>
          <p className="text-sm text-muted-foreground">根据你的使用场景，找到合适的配置</p>
        </div>

        {/* 4 个场景卡片 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {scenes.map((scene) => {
            const IconComponent = scene.icon
            return (
              <Link 
                key={scene.id} 
                href={scene.href}
                className="block group"
              >
                <Card className="h-full hover:shadow-md transition-all duration-300 border-muted group-hover:border-primary/30">
                  <CardHeader className="pb-2 pt-4">
                    {/* 图标区域 - 线性风格 */}
                    <div className={`w-10 h-10 rounded-lg ${scene.bgColor} flex items-center justify-center mb-2 mx-auto group-hover:bg-primary/10 transition-colors`}>
                      <IconComponent className={`h-5 w-5 ${scene.iconColor} group-hover:text-primary transition-colors`} strokeWidth={1.5} />
                    </div>
                    {/* 主标题（使用场景） */}
                    <CardTitle className="text-base text-center">{scene.title}</CardTitle>
                    {/* 配置级别标签 - 小字号、中性灰色、认知提示 */}
                    <p className="text-xs text-muted-foreground text-center mt-1">
                      {scene.buildLevel}
                    </p>
                  </CardHeader>
                  
                  <CardContent className="pt-0 text-center pb-4">
                    {/* 场景说明文案 */}
                    <CardDescription className="text-xs mb-3 min-h-[32px]">
                      {scene.description}
                    </CardDescription>
                    {/* CTA 统一为「查看推荐配置 →」 */}
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary transition-colors">
                      查看推荐配置
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
