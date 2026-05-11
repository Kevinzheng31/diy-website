'use client'

import Link from 'next/link'
import type { HomeSectionProps } from '@/types/homeModule'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Briefcase, Gamepad2, Palette, Coins, ArrowRight, type LucideIcon } from 'lucide-react'
import { useI18n } from '@/components/i18n/LanguageProvider'

interface SceneConfig {
  id: string
  title: string
  buildLevel: string
  description: string
  icon: LucideIcon
  href: string
}

interface HomeSectionSceneGuideProps extends HomeSectionProps {}

export default function HomeSectionSceneGuide({ enabled = true, className }: HomeSectionSceneGuideProps) {
  const { t } = useI18n()

  if (!enabled) return null

  const scenes: SceneConfig[] = [
    {
      id: 'office',
      title: t('home.scene.office.title', 'Office / Study'),
      buildLevel: t('home.scene.office.level', 'Entry Build'),
      description: t('home.scene.office.desc', 'Daily office, documents, and online learning.'),
      icon: Briefcase,
      href: '/products?scenario=office',
    },
    {
      id: 'value',
      title: t('home.scene.value.title', 'Best Value'),
      buildLevel: t('home.scene.value.level', 'Mainstream Build'),
      description: t('home.scene.value.desc', 'Balanced performance under budget constraints.'),
      icon: Coins,
      href: '/products?scenario=value',
    },
    {
      id: 'gaming',
      title: t('home.scene.gaming.title', 'Gaming / Esports'),
      buildLevel: t('home.scene.gaming.level', 'High-end Build'),
      description: t('home.scene.gaming.desc', 'Smooth gameplay and high-FPS competitive experience.'),
      icon: Gamepad2,
      href: '/products?scenario=gaming',
    },
    {
      id: 'creator',
      title: t('home.scene.creator.title', 'Creator / Design'),
      buildLevel: t('home.scene.creator.level', 'Flagship Build'),
      description: t('home.scene.creator.desc', 'Video editing, 3D modeling, and image processing.'),
      icon: Palette,
      href: '/products?scenario=creator',
    },
  ]

  return (
    <section className={`bg-muted/10 py-10 ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center reveal-up">
          <h2 className="mb-2 text-2xl font-semibold text-foreground">{t('home.scene.title', 'Not sure what to buy?')}</h2>
          <p className="text-sm text-muted-foreground">{t('home.scene.subtitle', 'Pick by usage scenario and find the right setup')}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {scenes.map((scene) => {
            const IconComponent = scene.icon
            return (
              <Link key={scene.id} href={scene.href} className="group block">
                <Card className="h-full border-muted/80 apple-hover-lift group-hover:border-primary/30">
                  <CardHeader className="pb-2 pt-4">
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-muted/55 transition-colors group-hover:bg-primary/10">
                      <IconComponent className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-primary" strokeWidth={1.5} />
                    </div>
                    <CardTitle className="text-center text-base">{scene.title}</CardTitle>
                    <p className="mt-1 text-center text-xs text-muted-foreground">{scene.buildLevel}</p>
                  </CardHeader>
                  <CardContent className="pb-4 pt-0 text-center">
                    <CardDescription className="mb-3 min-h-[32px] text-xs">{scene.description}</CardDescription>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors group-hover:text-primary">
                      {t('home.scene.cta', 'View recommended builds')}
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
