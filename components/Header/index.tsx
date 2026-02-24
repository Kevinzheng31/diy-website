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

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false)
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const pathname = usePathname()
  const router = useRouter()
  const { getItemCount, isHydrated: isCartHydrated } = useCart()
  const { currentUser, logout, isHydrated: isAuthHydrated } = useAuth()
  const itemCount = getItemCount()
  const userMenuRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { triggerHomeRefresh } = useHomeRefresh()

  // 点击外部关闭用户菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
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

  const handleLogout = () => {
    logout()
    setIsUserMenuOpen(false)
  }

  const isActive = (path: string) => {
    if (path === '/') {
      return pathname === '/'
    }
    return pathname.startsWith(path)
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 pointer-events-none">
      <div className="h-[72px] flex items-center px-4 md:px-6 pointer-events-none">
        {/* 品牌门头：点击 Logo 触发“真实刷新”体验（见 HomeRefreshContext） */}
        <div className="shrink-0 mr-4 md:mr-0 pointer-events-auto">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              triggerHomeRefresh()
            }}
            className="flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
            aria-label={`${BRAND_NAME}，点击刷新首页`}
          >
            <BrandLogo variant="header" priority />
          </button>
        </div>

        {/* 桌面端导航：与 Logo 留足间距 */}
        <nav className="hidden md:flex items-center gap-6 text-sm ml-12 pointer-events-auto">
          <Link 
            href="/" 
            className={`transition-colors hover:text-foreground/80 ${
              isActive('/') ? 'text-foreground font-medium' : 'text-foreground/60'
            }`}
          >
            首页
          </Link>
          <Link 
            href="/deals?from=super" 
            className={`transition-colors hover:text-foreground/80 flex items-center gap-1 ${
              isActive('/deals') ? 'text-foreground font-medium' : 'text-foreground/60'
            }`}
          >
            <span className="text-orange-500">🔥</span>
            超级特惠
          </Link>
          <Link 
            href="/build-center" 
            className={`transition-colors hover:text-foreground/80 ${
              isActive('/build-center') ? 'text-foreground font-medium' : 'text-foreground/60'
            }`}
          >
            装机中心
          </Link>
          {/* 产品分类 - 使用 static 定位的外层容器包裹按钮和 MegaMenu */}
          <div
            className="relative"
            onMouseEnter={() => setIsMegaMenuOpen(true)}
            onMouseLeave={() => setIsMegaMenuOpen(false)}
          >
            {/* 一级菜单按钮 */}
            <button 
              className={`transition-colors hover:text-foreground/80 flex items-center gap-1 ${
                isActive('/products') ? 'text-foreground font-medium' : 'text-foreground/60'
              }`}
            >
              产品分类
              <svg 
                className={`w-4 h-4 transition-transform ${isMegaMenuOpen ? 'rotate-180' : ''}`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {/* MegaMenu 下拉菜单 - 作为父级容器的子节点 */}
            <MegaMenu 
              isOpen={isMegaMenuOpen} 
              onClose={() => setIsMegaMenuOpen(false)} 
            />
          </div>
          <Link 
            href="/orders" 
            className={`transition-colors hover:text-foreground/80 ${
              isActive('/orders') ? 'text-foreground font-medium' : 'text-foreground/60'
            }`}
          >
            我的订单
          </Link>
          <Link 
            href="/help" 
            className={`transition-colors hover:text-foreground/80 ${
              isActive('/help') ? 'text-foreground font-medium' : 'text-foreground/60'
            }`}
          >
            帮助中心
          </Link>
        </nav>

        {/* 搜索框 - 中间 */}
        <div className="flex flex-1 items-center justify-center px-4 md:px-8 pointer-events-auto">
          <div className="relative w-full max-w-md">
            <svg 
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <Input
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onFocus={() => setIsSuggestionsOpen(true)}
              placeholder="搜索产品..."
              className="w-full pl-10 pr-4 h-9 bg-muted/50"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const query = (e.target as HTMLInputElement).value.trim()
                  if (query) {
                    setIsSuggestionsOpen(false)
                    saveRecentSearch(query)
                    router.push(`/search?q=${encodeURIComponent(query)}`)
                  }
                }
              }}
            />

            {/* 搜索建议面板 */}
            <SearchSuggestions
              isOpen={isSuggestionsOpen}
              onClose={() => setIsSuggestionsOpen(false)}
              onSelectSuggestion={(keyword) => {
                setSearchInput(keyword)
                setIsSuggestionsOpen(false)
                saveRecentSearch(keyword)
                router.push(`/search?q=${encodeURIComponent(keyword)}`)
              }}
            />
          </div>
        </div>

        {/* 用户中心和购物车 - 右侧 */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* 购物车 */}
          <Link 
            href="/cart" 
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {/* 购物车数量徽标 */}
            {isCartHydrated && itemCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1.5 flex items-center justify-center text-xs"
              >
                {itemCount > 99 ? '99+' : itemCount}
              </Badge>
            )}
          </Link>

          {/* 用户菜单 */}
          {isAuthHydrated && (
            <>
              {currentUser ? (
                <div className="relative hidden md:block" ref={userMenuRef}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="gap-2"
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <span className="text-sm">{currentUser.name}</span>
                    <svg className="h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </Button>

                  {/* 下拉菜单 */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-xl border bg-popover p-1 shadow-lg">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-accent transition-colors"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        退出登录
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/login">登录</Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link href="/register">注册</Link>
                  </Button>
                </div>
              )}
            </>
          )}

          {/* 移动端菜单按钮 */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden h-9 w-9 p-0"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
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

      {/* 移动端菜单 */}
      {isMenuOpen && (
        <div className="md:hidden border-t bg-background">
          {/* 移动端搜索框 */}
          <div className="p-4">
            <div className="relative">
              <svg 
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <Input
                type="search"
                placeholder="搜索产品..."
                className="w-full pl-10"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const query = (e.target as HTMLInputElement).value.trim()
                    if (query) {
                      setIsMenuOpen(false)
                      saveRecentSearch(query)
                      window.location.href = `/search?q=${encodeURIComponent(query)}`
                    }
                  }
                }}
              />
            </div>
          </div>

          <nav className="flex flex-col px-4 pb-4 space-y-1">
            <Link 
              href="/" 
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive('/') ? 'bg-accent font-medium' : 'hover:bg-accent/50'
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              首页
            </Link>
            <Link 
              href="/deals?from=super" 
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive('/deals') ? 'bg-accent font-medium' : 'hover:bg-accent/50'
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>🔥</span> 超级特惠
            </Link>
            <Link 
              href="/build-center" 
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive('/build-center') ? 'bg-accent font-medium' : 'hover:bg-accent/50'
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              装机中心
            </Link>
            <Link 
              href="/products" 
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive('/products') ? 'bg-accent font-medium' : 'hover:bg-accent/50'
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              产品分类
            </Link>
            <Link 
              href="/orders" 
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive('/orders') ? 'bg-accent font-medium' : 'hover:bg-accent/50'
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              我的订单
            </Link>
            <Link 
              href="/help" 
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive('/help') ? 'bg-accent font-medium' : 'hover:bg-accent/50'
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              帮助中心
            </Link>

            <div className="pt-4 mt-4 border-t space-y-2">
              {isAuthHydrated && (
                <>
                  {currentUser ? (
                    <>
                      <div className="px-3 py-2 text-sm text-muted-foreground">
                        你好，{currentUser.name}
                      </div>
                      <button
                        onClick={() => {
                          handleLogout()
                          setIsMenuOpen(false)
                        }}
                        className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-accent transition-colors"
                      >
                        退出登录
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <Button variant="outline" asChild className="w-full">
                        <Link href="/login" onClick={() => setIsMenuOpen(false)}>登录</Link>
                      </Button>
                      <Button asChild className="w-full">
                        <Link href="/register" onClick={() => setIsMenuOpen(false)}>注册</Link>
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </nav>
        </div>
      )}

    </header>
  )
}

