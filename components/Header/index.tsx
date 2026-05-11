'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useAuth } from '@/store/authStore'
import { useHomeRefresh } from '@/components/HomeRefreshContext'
import SearchSuggestions, { saveRecentSearch } from '@/components/search/SearchSuggestions'
import MegaMenu from '@/components/MegaMenu'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import BrandLogo from '@/components/BrandLogo'
import { BRAND_NAME } from '@/config/brand'
import LanguageSwitcher from '@/components/i18n/LanguageSwitcher'
import { useI18n } from '@/components/i18n'

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false)
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [isScrolled, setIsScrolled] = useState(false)

  const pathname = usePathname()
  const router = useRouter()
  const { getItemCount, isHydrated: isCartHydrated } = useCart()
  const { currentUser, logout, isHydrated: isAuthHydrated } = useAuth()
  const { triggerHomeRefresh } = useHomeRefresh()
  const { t } = useI18n()

  const itemCount = getItemCount()
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false)
      }
    }

    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isUserMenuOpen])

  const navItems = [
    { href: '/', label: t('header.home'), match: '/' },
    { href: '/deals?from=super', label: t('header.superDeals'), match: '/deals' },
    { href: '/build-center', label: t('header.buildCenter'), match: '/build-center' },
    { href: '/orders', label: t('header.orders'), match: '/orders' },
    { href: '/help', label: t('header.help'), match: '/help' },
  ]

  const isActive = (path: string) => (path === '/' ? pathname === '/' : pathname.startsWith(path))

  const handleSearchSubmit = (query: string) => {
    const normalized = query.trim()
    if (!normalized) return
    saveRecentSearch(normalized)
    setIsSuggestionsOpen(false)
    router.push(`/search?q=${encodeURIComponent(normalized)}`)
  }

  return (
    <header className={`sticky top-0 z-50 w-full border-b transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isScrolled ? 'glass-nav border-white/70 shadow-[0_10px_30px_rgba(15,23,42,0.08)]' : 'border-transparent bg-transparent'}`}>
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center px-4 md:px-6">
        <div className="shrink-0 mr-4 md:mr-6">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              triggerHomeRefresh()
            }}
            className="flex items-center rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label={`${BRAND_NAME}, ${t('header.home')}`}
          >
            <BrandLogo variant="header" priority />
          </button>
        </div>

        <nav className="hidden shrink-0 items-center gap-5 text-sm md:flex">
          {navItems.slice(0, 3).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-2.5 py-1.5 transition-all duration-300 ${isActive(item.match) ? 'bg-white/80 text-foreground shadow-[0_4px_14px_rgba(15,23,42,0.08)]' : 'text-foreground/65 hover:text-foreground'
              }`}
            >
              {item.label}
            </Link>
          ))}

          <div
            className="relative"
            onMouseEnter={() => setIsMegaMenuOpen(true)}
            onMouseLeave={() => setIsMegaMenuOpen(false)}
          >
            <button
              className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 transition-all duration-300 ${isActive('/products') ? 'bg-white/80 text-foreground shadow-[0_4px_14px_rgba(15,23,42,0.08)]' : 'text-foreground/65 hover:text-foreground'
              }`}
            >
              {t('header.products')}
              <svg
                className={`w-4 h-4 transition-transform ${isMegaMenuOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <MegaMenu isOpen={isMegaMenuOpen} onClose={() => setIsMegaMenuOpen(false)} />
          </div>

          {navItems.slice(3).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-2.5 py-1.5 transition-all duration-300 ${isActive(item.match) ? 'bg-white/80 text-foreground shadow-[0_4px_14px_rgba(15,23,42,0.08)]' : 'text-foreground/65 hover:text-foreground'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-1 items-center justify-center px-4 md:px-6">
          <div className="relative w-full max-w-md">
            <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onFocus={() => setIsSuggestionsOpen(true)}
              placeholder={t('header.searchPlaceholder')}
              className="h-10 w-full rounded-full border-white/70 bg-white/72 pl-10 pr-4 shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearchSubmit((e.target as HTMLInputElement).value)
              }}
            />
            <SearchSuggestions
              isOpen={isSuggestionsOpen}
              onClose={() => setIsSuggestionsOpen(false)}
              onSelectSuggestion={(keyword) => {
                setSearchInput(keyword)
                handleSearchSubmit(keyword)
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />

          <Link
            href="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-accent/80 hover:text-accent-foreground transition-all duration-300"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {isCartHydrated && itemCount > 0 && (
              <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1.5 flex items-center justify-center text-xs">
                {itemCount > 99 ? '99+' : itemCount}
              </Badge>
            )}
          </Link>

          {isAuthHydrated && (
            <>
              {currentUser ? (
                <div className="relative hidden md:block" ref={userMenuRef}>
                  <Button variant="ghost" size="sm" onClick={() => setIsUserMenuOpen(!isUserMenuOpen)} className="gap-2 rounded-full px-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <span className="text-sm whitespace-nowrap">{currentUser.name}</span>
                  </Button>
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-white/70 bg-popover/95 p-1.5 shadow-[0_20px_40px_rgba(15,23,42,0.16)]">
                      <button
                        onClick={() => {
                          logout()
                          setIsUserMenuOpen(false)
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-accent/70"
                      >
                        {t('header.logout')}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/login">{t('header.login')}</Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link href="/register">{t('header.register')}</Link>
                  </Button>
                </div>
              )}
            </>
          )}

          <Button variant="ghost" size="sm" className="h-10 w-10 rounded-full p-0 md:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </Button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="border-t border-white/70 bg-background/95 page-enter md:hidden">
          <div className="p-4">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <Input
                type="search"
                placeholder={t('header.searchPlaceholder')}
                className="w-full pl-10"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearchSubmit((e.target as HTMLInputElement).value)
                    setIsMenuOpen(false)
                  }
                }}
              />
            </div>
          </div>

          <nav className="flex flex-col px-4 pb-4 space-y-1">
            {[...navItems, { href: '/products', label: t('header.products'), match: '/products' }].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center rounded-xl px-3 py-2 text-sm transition-colors ${
                  isActive(item.match) ? 'bg-accent/85 font-medium' : 'hover:bg-accent/50'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}

