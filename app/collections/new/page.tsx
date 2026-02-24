'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, ChevronLeft, ChevronRight, Package } from 'lucide-react'
import type { NewProduct } from '@/types/homeContent'

// 每页显示数量
const PAGE_SIZE = 12

type DataState = 'loading' | 'ready' | 'error'

/**
 * 新品上市专区列表页
 * 
 * 功能：
 * - 展示所有 is_active=true 的新品上市商品
 * - PC端：分页显示（每页12个）
 * - 移动端：无限滚动
 * - 数据 < 12 时不显示分页控件
 * - 数据 = 0 时显示空状态
 * 
 * 数据来源：
 * - 与首页「新品上市」模块完全一致
 * - 使用 home_new_products 表，按 order_index ASC 排序
 */
export default function NewProductsCollectionPage() {
  const [newProducts, setNewProducts] = useState<NewProduct[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')
  
  // PC 分页状态
  const [currentPage, setCurrentPage] = useState(1)
  
  // 移动端无限滚动状态
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  
  // 判断是否为移动端
  const [isMobile, setIsMobile] = useState(false)

  // 监听窗口大小变化
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        setDataState('loading')
        
        const response = await fetch('/api/collections/new-products', {
          cache: 'no-store'
        })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          const validProducts = result.data.filter((item: NewProduct) => item.product && item.product.id)
          setNewProducts(validProducts)
          setDataState('ready')
        } else {
          setNewProducts([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('加载新品上市失败:', error)
        setNewProducts([])
        setDataState('error')
      }
    }

    loadData()
  }, [])

  // 无限滚动 - 监听滚动到底部
  const loadMore = useCallback(() => {
    if (isLoadingMore || displayCount >= newProducts.length) return
    
    setIsLoadingMore(true)
    // 模拟加载延迟，让用户看到加载状态
    setTimeout(() => {
      setDisplayCount(prev => Math.min(prev + PAGE_SIZE, newProducts.length))
      setIsLoadingMore(false)
    }, 300)
  }, [isLoadingMore, displayCount, newProducts.length])

  // 移动端无限滚动 IntersectionObserver
  useEffect(() => {
    if (!isMobile || dataState !== 'ready') return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore()
        }
      },
      { threshold: 0.1 }
    )

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current)
    }

    return () => observer.disconnect()
  }, [isMobile, dataState, loadMore])

  // 计算分页数据
  const totalPages = Math.ceil(newProducts.length / PAGE_SIZE)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const endIndex = startIndex + PAGE_SIZE
  
  // PC端显示当前页数据，移动端显示累计加载的数据
  const displayProducts = isMobile 
    ? newProducts.slice(0, displayCount)
    : newProducts.slice(startIndex, endIndex)

  // 是否显示分页控件（PC端且数据 >= 12）
  const showPagination = !isMobile && newProducts.length > PAGE_SIZE

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <Link href="/" className="hover:text-primary transition-colors">首页</Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-foreground">新品上市</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">新品上市</h1>
            <Badge className="bg-green-500 hover:bg-green-600">
              <Package className="h-3 w-3 mr-1" />
              新品
            </Badge>
          </div>
          <p className="mt-2 text-muted-foreground">
            最新上架的产品
          </p>
        </div>

        {/* 工具栏 */}
        {dataState === 'ready' && newProducts.length > 0 && (
          <Card className="mb-6">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  共 <span className="font-semibold text-foreground">{newProducts.length}</span> 件新品
                </span>
                {showPagination && (
                  <span className="text-sm text-muted-foreground">
                    第 {currentPage} / {totalPages} 页
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 加载状态 */}
        {dataState === 'loading' && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">正在加载新品上市...</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 错误状态 */}
        {dataState === 'error' && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center">
                <svg
                  className="w-16 h-16 mb-4 text-destructive"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-destructive text-lg font-semibold mb-2">加载失败</p>
                <p className="text-muted-foreground text-sm mb-4">请稍后重试</p>
                <Button variant="destructive" onClick={() => window.location.reload()}>
                  重新加载
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 空状态 */}
        {dataState === 'ready' && newProducts.length === 0 && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center">
                <Package className="w-16 h-16 mb-4 text-muted-foreground" />
                <p className="text-lg font-medium mb-2">暂无新品上市</p>
                <p className="text-muted-foreground text-sm mb-4">精选新品即将上线</p>
                <Button variant="outline" asChild>
                  <Link href="/products">浏览所有商品</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 产品列表 */}
        {dataState === 'ready' && newProducts.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {displayProducts.map((newProduct) => {
                const product = newProduct.product
                if (!product) return null

                return (
                  <ProductCard
                    key={newProduct.id}
                    id={product.id}
                    name={product.name}
                    image={product.image_url || PLACEHOLDER_IMAGE}
                    originalPrice={product.price_original || 0}
                    currentPrice={product.price_current || 0}
                    badge="新品"
                    link={`/products/${product.id}`}
                    stock={(product as any).stock || 0}
                    status={product.status || 'active'}
                  />
                )
              })}
            </div>

            {/* PC端分页控件 */}
            {showPagination && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  上一页
                </Button>
                
                {/* 页码按钮 */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    // 显示逻辑：第一页、最后一页、当前页及相邻页
                    const showPage = 
                      page === 1 || 
                      page === totalPages || 
                      Math.abs(page - currentPage) <= 1

                    // 显示省略号
                    const showEllipsisBefore = page === currentPage - 2 && currentPage > 3
                    const showEllipsisAfter = page === currentPage + 2 && currentPage < totalPages - 2

                    if (showEllipsisBefore || showEllipsisAfter) {
                      return (
                        <span key={page} className="px-2 text-muted-foreground">
                          ...
                        </span>
                      )
                    }

                    if (!showPage) return null

                    return (
                      <Button
                        key={page}
                        variant={page === currentPage ? 'default' : 'outline'}
                        size="sm"
                        className="w-9 h-9"
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </Button>
                    )
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  下一页
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}

            {/* 移动端加载更多指示器 */}
            {isMobile && displayCount < newProducts.length && (
              <div ref={loadMoreRef} className="mt-8 flex justify-center">
                {isLoadingMore ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>加载更多...</span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">向下滚动加载更多</span>
                )}
              </div>
            )}

            {/* 移动端已加载完毕提示 */}
            {isMobile && displayCount >= newProducts.length && newProducts.length > PAGE_SIZE && (
              <div className="mt-8 text-center text-sm text-muted-foreground">
                已加载全部 {newProducts.length} 件新品
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
