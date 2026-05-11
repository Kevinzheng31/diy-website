'use client'

import Link from 'next/link'
import { Separator } from '@/components/ui/separator'
import BrandLogo from '@/components/BrandLogo'
import { BRAND_NAME } from '@/config/brand'
import { useI18n } from '@/components/i18n/LanguageProvider'

export default function Footer() {
  const { t } = useI18n()
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-white/70 bg-white/70 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="mb-4 flex items-center gap-4">
              <BrandLogo variant="footer" />
              <div className="flex flex-col justify-center">
                <span className="text-base font-semibold leading-tight">{BRAND_NAME}</span>
                <span className="text-sm leading-tight text-muted-foreground">
                  {t('footer.brandSubtitle', 'Professional PC DIY and peripheral platform')}
                </span>
              </div>
            </Link>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-wide text-foreground/90">{t('footer.site.title', 'Site')}</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/about" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {t('footer.site.about', 'About')}
                </Link>
              </li>
              <li>
                <Link href="/help" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {t('footer.site.help', 'Help')}
                </Link>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">service@diy-store.com</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-wide text-foreground/90">{t('footer.shopping.title', 'Shopping')}</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/orders" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {t('footer.shopping.orders', 'Orders')}
                </Link>
              </li>
              <li>
                <Link href="/returns" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {t('footer.shopping.afterSales', 'After-sales')}
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {t('footer.shopping.shipping', 'Shipping')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-wide text-foreground/90">{t('footer.more.title', 'More')}</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/merchant" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {t('footer.more.merchant', 'Merchant')}
                </Link>
              </li>
              <li>
                <Link href="/feedback" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {t('footer.more.feedback', 'Feedback')}
                </Link>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">{t('footer.more.comingSoon', 'More features are coming')}</span>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-9 opacity-70" />

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; {currentYear} {BRAND_NAME} - {t('footer.copyright', 'All Rights Reserved.')}
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              {t('footer.privacy', 'Privacy')}
            </Link>
            <Link href="/terms" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              {t('footer.terms', 'Terms')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
