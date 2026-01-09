'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import type { FeaturedDeal } from '@/types/homeContent'

export default function FeaturedProducts() {
  const [featuredDeals, setFeaturedDeals] = useState<FeaturedDeal[]>([])
  const [loading, setLoading] = useState(true)

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        // 只加载今日特价数据（新品上市已移至独立的 NewProducts 组件）
        const dealsRes = await fetch('/api/home/daily-deals', { cache: 'no-store' })
        const dealsResult = await dealsRes.json()

        // 处理今日特价数据：从 { data: [...] } 格式转换
        if (dealsRes.ok && dealsResult.data && Array.isArray(dealsResult.data)) {
          // 1. 过滤掉没有 product 的项（双重保护）
          let transformedDeals = dealsResult.data
            .filter((deal: any) => deal.product && deal.product.id)
            .map((deal: any) => ({
              id: deal.id,
              product_id: deal.product.id,
              product: deal.product,
              is_active: deal.is_active ?? true,
              // 优先使用 order_index，如果为 null，再用 sort（兼容历史字段）
              order_index: deal.order_index ?? deal.sort ?? 0,
            }))

          // 2. 去重：同一 product_id 只保留一个（双重保护，虽然 API 已去重）
          const productMap = new Map<string, typeof transformedDeals[0]>()
          transformedDeals.forEach((deal: typeof transformedDeals[0]) => {
            const existingDeal = productMap.get(deal.product_id)
            if (!existingDeal || deal.order_index < existingDeal.order_index) {
              productMap.set(deal.product_id, deal)
            }
          })
          transformedDeals = Array.from(productMap.values())

          // 3. 按 order_index 排序
          transformedDeals.sort((a: typeof transformedDeals[0], b: typeof transformedDeals[0]) => a.order_index - b.order_index)

          // 4. 限制最多显示 4 个商品
          console.log('[FeaturedProducts] loaded daily deals:', transformedDeals.length)
          setFeaturedDeals(transformedDeals.slice(0, 4))
        } else {
          console.log('[FeaturedProducts] no daily deals data or error:', dealsResult.error)
          setFeaturedDeals([])
        }
      } catch (error) {
        console.error('[FeaturedProducts] 加载数据失败:', error)
        setFeaturedDeals([]) // 确保错误时也设置为空数组
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  return (
    <section className="py-12 bg-gray-50">
      <div className="container mx-auto px-4">
        {/* 今日特价 */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">今日特价</h2>
              <p className="text-gray-600">限时优惠，错过再等一年</p>
            </div>
            <Link href="/deals?from=today" className="text-blue-600 hover:text-blue-700 font-semibold">
              查看更多 →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              <div className="col-span-4 text-center py-8 text-gray-500">加载中...</div>
            ) : featuredDeals.length === 0 ? (
              <div className="col-span-4 text-center py-8 text-gray-500">暂无特价商品</div>
            ) : (
              featuredDeals.map((deal) => {
                const product = deal.product
                if (!product) return null
                return (
                  <ProductCard 
                    key={deal.id} 
                    id={product.id}
                    name={product.name}
                    image={product.image_url || ''}
                    originalPrice={product.price_original || 0}
                    currentPrice={product.price_current || 0}
                    reviews={0}
                    badge="特价"
                    link={`/products/${product.id}`}
                  />
                )
              })
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

