'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useAuth } from '@/store/authStore'
import SearchSuggestions from '@/components/search/SearchSuggestions'

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const pathname = usePathname()
  const router = useRouter()
  const { getItemCount, isHydrated: isCartHydrated } = useCart()
  const { currentUser, logout, isHydrated: isAuthHydrated } = useAuth()
  const itemCount = getItemCount()
  const userMenuRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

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
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">DIY</span>
            </div>
            <span className="text-xl font-bold text-gray-900">电脑DIY平台</span>
          </Link>

          {/* 桌面端导航菜单 */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link 
              href="/" 
              className={`transition-colors ${
                isActive('/') 
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600 pb-1' 
                  : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              首页
            </Link>
            <Link 
              href="/products" 
              className={`transition-colors ${
                isActive('/products') 
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600 pb-1' 
                  : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              产品分类
            </Link>
            <Link 
              href="/build-center" 
              className={`transition-colors ${
                isActive('/build-center') 
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600 pb-1' 
                  : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              装机中心
            </Link>
            <Link 
              href="/orders" 
              className={`transition-colors ${
                isActive('/orders') 
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600 pb-1' 
                  : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              我的订单
            </Link>
            <Link 
              href="/wishlist" 
              className={`transition-colors ${
                isActive('/wishlist') 
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600 pb-1' 
                  : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              收藏
            </Link>
            <Link 
              href="/help" 
              className={`transition-colors ${
                isActive('/help') 
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600 pb-1' 
                  : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              帮助中心
            </Link>
            <Link 
              href="/about" 
              className={`transition-colors ${
                isActive('/about') 
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600 pb-1' 
                  : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              关于我们
            </Link>
          </nav>

          {/* 搜索框和用户操作 */}
          <div className="hidden md:flex items-center space-x-4 flex-1 max-w-md ml-8">
            <div className="relative flex-1">
              <input
                ref={searchInputRef}
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onFocus={() => setIsSuggestionsOpen(true)}
                placeholder="搜索产品..."
                className="w-full px-4 py-2 bg-white text-gray-900 placeholder-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent caret-gray-900"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const query = (e.target as HTMLInputElement).value.trim()
                    if (query) {
                      setIsSuggestionsOpen(false)
                      router.push(`/search?q=${encodeURIComponent(query)}`)
                    }
                  }
                }}
              />
              <button
                onClick={(e) => {
                  e.preventDefault()
                  const query = searchInput.trim()
                  if (query) {
                    setIsSuggestionsOpen(false)
                    router.push(`/search?q=${encodeURIComponent(query)}`)
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* 搜索建议面板 */}
              <SearchSuggestions
                isOpen={isSuggestionsOpen}
                onClose={() => setIsSuggestionsOpen(false)}
                onSelectSuggestion={(keyword) => {
                  setSearchInput(keyword)
                  setIsSuggestionsOpen(false)
                  router.push(`/search?q=${encodeURIComponent(keyword)}`)
                }}
                onOpenFilter={() => {
                  // 触发全局事件或回调，让页面打开 FilterDrawer
                  // 这里先关闭建议面板，然后触发自定义事件
                  setIsSuggestionsOpen(false)
                  window.dispatchEvent(new CustomEvent('openFilterDrawer'))
                }}
              />
            </div>
          </div>

          {/* 用户中心和购物车 */}
          <div className="hidden md:flex items-center space-x-4">
            <Link href="/cart" className="relative p-2 text-gray-700 hover:text-blue-600 transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {/* 购物车数量徽标 - 只在已加载且数量大于0时显示 */}
              {isCartHydrated && itemCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </Link>

            {/* 用户菜单 */}
            {isAuthHydrated && (
              <>
                {currentUser ? (
                  <div className="relative" ref={userMenuRef}>
                    <button
                      onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                      className="flex items-center space-x-2 px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="text-sm font-medium">你好，{currentUser.name}</span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* 下拉菜单 */}
                    {isUserMenuOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          退出登录
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <Link href="/login" className="px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors">
                      登录
                    </Link>
                    <Link href="/register" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      注册
                    </Link>
                  </>
                )}
              </>
            )}
          </div>

          {/* 移动端菜单按钮 */}
          <button
            className="md:hidden p-2 text-gray-700"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* 移动端菜单 */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t">
            {/* 移动端搜索框 */}
            <div className="px-4 mb-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="搜索产品..."
                  className="w-full px-4 py-2 bg-white text-gray-900 placeholder-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent caret-gray-900"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const query = (e.target as HTMLInputElement).value.trim()
                      if (query) {
                        setIsMenuOpen(false)
                        window.location.href = `/search?q=${encodeURIComponent(query)}`
                      }
                    }
                  }}
                />
                <button
                  onClick={(e) => {
                    e.preventDefault()
                    const input = (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement)
                    const query = input?.value.trim()
                    if (query) {
                      setIsMenuOpen(false)
                      window.location.href = `/search?q=${encodeURIComponent(query)}`
                    }
                  }}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>
            </div>
            <nav className="flex flex-col space-y-3">
              <Link 
                href="/" 
                className={`transition-colors py-2 ${
                  isActive('/') 
                    ? 'text-blue-600 font-semibold bg-blue-50 rounded px-2' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                首页
              </Link>
              <Link 
                href="/products" 
                className={`transition-colors py-2 ${
                  isActive('/products') 
                    ? 'text-blue-600 font-semibold bg-blue-50 rounded px-2' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                产品分类
              </Link>
              <Link 
                href="/build-center" 
                className={`transition-colors py-2 ${
                  isActive('/build-center') 
                    ? 'text-blue-600 font-semibold bg-blue-50 rounded px-2' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                装机中心
              </Link>
              <Link 
                href="/orders" 
                className={`transition-colors py-2 ${
                  isActive('/orders') 
                    ? 'text-blue-600 font-semibold bg-blue-50 rounded px-2' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                我的订单
              </Link>
              <Link 
                href="/wishlist" 
                className={`transition-colors py-2 ${
                  isActive('/wishlist') 
                    ? 'text-blue-600 font-semibold bg-blue-50 rounded px-2' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                收藏
              </Link>
              <Link 
                href="/help" 
                className={`transition-colors py-2 ${
                  isActive('/help') 
                    ? 'text-blue-600 font-semibold bg-blue-50 rounded px-2' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                帮助中心
              </Link>
              <Link 
                href="/about" 
                className={`transition-colors py-2 ${
                  isActive('/about') 
                    ? 'text-blue-600 font-semibold bg-blue-50 rounded px-2' 
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                关于我们
              </Link>
              <div className="pt-4 border-t space-y-2">
                {isAuthHydrated && (
                  <>
                    {currentUser ? (
                      <>
                        <div className="px-4 py-2 text-sm text-gray-700">
                          你好，{currentUser.name}
                        </div>
                        <Link href="/orders" className="block text-center px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors">
                          我的订单
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full text-center px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors"
                        >
                          退出登录
                        </button>
                      </>
                    ) : (
                      <>
                        <Link href="/login" className="block text-center px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors">
                          登录
                        </Link>
                        <Link href="/register" className="block text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                          注册
                        </Link>
                      </>
                    )}
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}

