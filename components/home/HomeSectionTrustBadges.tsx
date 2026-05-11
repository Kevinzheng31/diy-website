'use client'

import type { HomeSectionProps } from '@/types/homeModule'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, Headphones, Truck, RotateCcw } from 'lucide-react'
import { useI18n } from '@/components/i18n/LanguageProvider'

interface HomeSectionTrustBadgesProps extends HomeSectionProps {}

export default function HomeSectionTrustBadges({ enabled = true, className }: HomeSectionTrustBadgesProps) {
  const { t } = useI18n()

  if (!enabled) return null

  const trustItems = [
    {
      id: 'authentic',
      title: t('home.trust.authentic.title', 'Authenticity Guaranteed'),
      description: t('home.trust.authentic.desc', 'Products are inspected and verified for reliability.'),
      icon: ShieldCheck,
      iconColor: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      id: 'support',
      title: t('home.trust.support.title', 'Expert Support'),
      description: t('home.trust.support.desc', 'One-on-one guidance from our hardware specialists.'),
      icon: Headphones,
      iconColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      id: 'shipping',
      title: t('home.trust.shipping.title', 'Fast Shipping'),
      description: t('home.trust.shipping.desc', 'Orders are processed quickly with nationwide delivery.'),
      icon: Truck,
      iconColor: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    {
      id: 'aftersales',
      title: t('home.trust.aftersales.title', 'After-sales Policy'),
      description: t('home.trust.aftersales.desc', 'Transparent after-sales terms for used and discounted products.'),
      icon: RotateCcw,
      iconColor: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ]

  return (
    <section className={`bg-background py-10 ${className || ''}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="apple-panel reveal-up">
          <CardHeader className="pb-4 text-center">
            <CardTitle className="text-2xl font-semibold">{t('home.trust.title', 'Platform Assurance')}</CardTitle>
            <CardDescription className="text-sm">{t('home.trust.subtitle', 'A reliable and secure shopping experience')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {trustItems.map((item) => {
                const IconComponent = item.icon
                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center rounded-2xl border border-white/70 bg-white/65 p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(15,23,42,0.1)]"
                  >
                    <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${item.bgColor}`}>
                      <IconComponent className={`h-5 w-5 ${item.iconColor}`} />
                    </div>
                    <h3 className="mb-1 text-sm font-medium text-foreground">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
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
