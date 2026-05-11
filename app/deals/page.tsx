'use client'

import { useState, useEffect, Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { Separator } from '@/components/ui/separator'
import { withLanguageQuery } from '@/utils/i18n/common'

// Dashboard 组件
import DealsSummaryPanel from '@/components/deals/DealsSummaryPanel'
import DealsFilterBar, { DealType } from '@/components/deals/DealsFilterBar'
import DealProductCard from '@/components/deals/DealProductCard'
import DealsTrustBadges from '@/components/deals/DealsTrustBadges'

// 统一的产品数据类型
interface DealProduct {
  id: string
  name: string
  subtitle?: string
  image: string
  originalPrice: number
  currentPrice: number
  discountPercent: number
  dealType: 'used' | 'like_new' | 'new_deal' | 'clearance'
  stock: number
  link: string
  status?: 'ON_SALE' | 'OFF_SALE'
  derived_status?: 'ON_SALE' | 'OFF_SALE'
}

// 统计数据类型
interface DealsStats {
  totalDeals: number
  averageDiscount: number
  lowStockCount: number
  soldToday: number
  typeCounts: {
    all: number
    used: number
    like_new: number
    new_deal: number
    clearance: number
  }
}

function DealsContent() {
  const searchParams = useSearchParams()
  const { language } = useI18n()
  
  // 产品数据
  const [products, setProducts] = useState<DealProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // 统计数据
  const [stats, setStats] = useState<DealsStats>({
    totalDeals: 0,
    averageDiscount: 0,
    lowStockCount: 0,
    soldToday: 0,
    typeCounts: { all: 0, used: 0, like_new: 0, new_deal: 0, clearance: 0 },
  })
  const [statsLoading, setStatsLoading] = useState(true)

  // 筛选状态
  const initialTab = (searchParams.get('type') as DealType) || 'all'
  const [activeTab, setActiveTab] = useState<DealType>(initialTab)
  const [discountFilter, setDiscountFilter] = useState('all')
  const [priceFilter, setPriceFilter] = useState('all')
  const [inStockOnly, setInStockOnly] = useState(true)

  // 加载统计数据
  useEffect(() => {
    async function loadStats() {
      try {
        setStatsLoading(true)
        const response = await fetch('/api/deals/stats', { cache: 'no-store' })
        const result = await response.json()
        
        if (result.data) {
          setStats(result.data)
        }
      } catch (err) {
        console.error('[DealsPage] Failed to load stats:', err)
      } finally {
        setStatsLoading(false)
      }
    }

    loadStats()
  }, [])

  // 加载产品数据
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(withLanguageQuery('/api/deals', language), { cache: 'no-store' })
        const result = await response.json()

        if (result.error) {
          throw new Error(result.error)
        }

        if (!result.data || !Array.isArray(result.data)) {
          setProducts([])
          return
        }

        // 转换数据格式 - 使用防御性访问，确保任意字段缺失不会导致崩溃
        const transformedProducts: DealProduct[] = []
        
        for (const item of result.data) {
          try {
            // 防御性检查：必须有 id
            if (!item?.id) {
              console.warn('[DealsPage] 跳过无效数据: 缺少 id', item)
              continue
            }

            // 安全获取价格数据
            const originalPrice = Number(item.original_price) || 0
            const dealPrice = Number(item.deal_price) || 0
            const discountPercentRaw = Number(item.discount_percent) || 0

            // 计算最终价格
            let finalDealPrice = dealPrice
            if (!finalDealPrice && discountPercentRaw > 0 && originalPrice > 0) {
              finalDealPrice = originalPrice * (1 - discountPercentRaw / 100)
            }
            if (!finalDealPrice) {
              finalDealPrice = originalPrice
            }

            // 计算折扣百分比
            let discountPercent = discountPercentRaw
            if (!discountPercent && originalPrice > 0 && originalPrice > finalDealPrice) {
              discountPercent = Math.round(((originalPrice - finalDealPrice) / originalPrice) * 100)
            }

            // 映射 deal_type（防御性）
            let dealType: DealProduct['dealType'] = 'new_deal'
            const rawDealType = item.deal_type || ''
            if (rawDealType === 'used') dealType = 'used'
            else if (rawDealType === 'like_new') dealType = 'like_new'
            else if (rawDealType === 'clearance') dealType = 'clearance'

            // 安全获取图片
            const image = item.cover_image || item.image || ''

            // 打印每条数据的关键字段（调试用）
            console.log(`[DealsPage] 处理商品: id=${item.id}, price=${finalDealPrice}, image=${image ? '有' : '无'}`)

            transformedProducts.push({
              id: String(item.id),
              name: item.title || item.name || '未命名商品',
              subtitle: item.subtitle || undefined,
              image,
              originalPrice,
              currentPrice: finalDealPrice,
              discountPercent,
              dealType,
              stock: Number(item.stock) || 0,
              link: `/products/${item.id}`,  // 统一跳转到商品详情页
              status: item.status || 'OFF_SALE',
              derived_status: item.derived_status || 'OFF_SALE',
            })
          } catch (itemError) {
            console.error('[DealsPage] 处理单条数据失败:', item?.id, itemError)
            // 继续处理其他数据，不中断整个列表
          }
        }
        
        console.log(`[DealsPage] 成功处理 ${transformedProducts.length}/${result.data.length} 条数据`)

        setProducts(transformedProducts)
      } catch (err: any) {
        console.error('[DealsPage] Failed to load products:', err)
        setError(err.message || '加载失败，请稍后重试')
        setProducts([])
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [language])

  // 筛选产品
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Tab 筛选
      if (activeTab !== 'all' && product.dealType !== activeTab) {
        return false
      }

      // 库存筛选
      if (inStockOnly && product.stock <= 0) {
        return false
      }

      // 折扣筛选
      if (discountFilter !== 'all') {
        const minDiscount = parseInt(discountFilter)
        if (product.discountPercent < minDiscount) {
          return false
        }
      }

      // 价格筛选
      if (priceFilter !== 'all') {
        const price = product.currentPrice
        switch (priceFilter) {
          case '0-100':
            if (price > 100) return false
            break
          case '100-500':
            if (price < 100 || price > 500) return false
            break
          case '500-1000':
            if (price < 500 || price > 1000) return false
            break
          case '1000+':
            if (price < 1000) return false
            break
        }
      }

      return true
    })
  }, [products, activeTab, inStockOnly, discountFilter, priceFilter])

  // 计算筛选后的类型数量
  const filteredCounts = useMemo(() => {
    const counts = { all: 0, used: 0, like_new: 0, new_deal: 0, clearance: 0 }
    
    products.forEach((product) => {
      // 应用除 tab 外的所有筛选条件
      if (inStockOnly && product.stock <= 0) return
      if (discountFilter !== 'all' && product.discountPercent < parseInt(discountFilter)) return
      if (priceFilter !== 'all') {
        const price = product.currentPrice
        if (priceFilter === '0-100' && price > 100) return
        if (priceFilter === '100-500' && (price < 100 || price > 500)) return
        if (priceFilter === '500-1000' && (price < 500 || price > 1000)) return
        if (priceFilter === '1000+' && price < 1000) return
      }
      
      counts.all++
      const type = product.dealType as keyof typeof counts
      if (counts[type] !== undefined) {
        counts[type]++
      }
    })
    
    return counts
  }, [products, inStockOnly, discountFilter, priceFilter])

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* 页面标题 */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">超级特惠</h1>
          <p className="text-muted-foreground mt-1">
            精选二手 / 开箱 / 全新特价，性价比之选
          </p>
        </div>

        <Separator className="mb-6" />

        {/* 1. 促销概览面板 */}
        <section className="mb-6">
          <DealsSummaryPanel
            data={{
              totalDeals: stats.totalDeals,
              averageDiscount: stats.averageDiscount,
              lowStockCount: stats.lowStockCount,
              soldToday: stats.soldToday,
            }}
            loading={statsLoading}
          />
        </section>

        {/* 2. 筛选区 */}
        <section className="mb-6">
          <DealsFilterBar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            discountFilter={discountFilter}
            onDiscountChange={setDiscountFilter}
            priceFilter={priceFilter}
            onPriceChange={setPriceFilter}
            inStockOnly={inStockOnly}
            onInStockChange={setInStockOnly}
            counts={filteredCounts}
          />
        </section>

        {/* 3. 商品列表 */}
        <section className="mb-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square bg-muted rounded-t-lg" />
                  <div className="p-4 space-y-3 border border-t-0 rounded-b-lg">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="h-6 bg-muted rounded w-1/3" />
                    <div className="h-8 bg-muted rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12 bg-destructive/10 rounded-lg border border-destructive/20">
              <p className="text-destructive text-lg mb-2">加载失败</p>
              <p className="text-destructive/80 text-sm">{error}</p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <DealProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  subtitle={product.subtitle}
                  image={product.image}
                  originalPrice={product.originalPrice}
                  currentPrice={product.currentPrice}
                  discountPercent={product.discountPercent}
                  dealType={product.dealType}
                  stock={product.stock}
                  link={product.link}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-muted/30 rounded-lg border border-dashed">
              <div className="text-5xl mb-4">🔍</div>
              <h2 className="text-xl font-semibold text-foreground mb-2">
                暂无符合条件的商品
              </h2>
              <p className="text-muted-foreground text-sm">
                尝试调整筛选条件或查看其他分类
              </p>
            </div>
          )}
        </section>

        {/* 4. 信任模块 */}
        <section>
          <h2 className="text-lg font-semibold mb-4">购物保障</h2>
          <DealsTrustBadges />
        </section>
      </div>
    </div>
  )
}

export default function DealsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    }>
      <DealsContent />
    </Suspense>
  )
}
