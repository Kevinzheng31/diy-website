'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import type { FeaturedDeal } from '@/types/homeContent'

type DataState = 'loading' | 'ready' | 'error'

export default function FeaturedProducts() {
  const [featuredDeals, setFeaturedDeals] = useState<FeaturedDeal[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        // 【状态修复】明确设置为 loading，禁止在 loading 期间判断 data.length
        setDataState('loading')
        setFeaturedDeals([]) // 重置数据，避免显示旧数据
        
        // 只加载今日特价数据（新品上市已移至独立的 NewProducts 组件）
        const dealsRes = await fetch('/api/home/daily-deals', { cache: 'no-store' })
        const dealsResult = await dealsRes.json()

        // 处理今日特价数据：API 已经过滤了 is_active=true 和时间，并按 order_index 排序
        // 这里只需要：1) 过滤掉没有 product 的项（双重保护），2) 限制显示前4个
        if (dealsRes.ok && dealsResult.data && Array.isArray(dealsResult.data)) {
          // 过滤掉没有 product 的项（双重保护）
          const validDeals = dealsResult.data
            .filter((deal: any) => deal.product && deal.product.id)
            .map((deal: any) => ({
              id: deal.id,
              product_id: deal.product.id,
              product: deal.product,
              is_active: deal.is_active ?? true,
              order_index: deal.order_index ?? deal.sort ?? 0,
            }))

          // API 已经按 order_index 排序，直接取前4个
          const displayDeals = validDeals.slice(0, 4)
          
          console.log('[FeaturedProducts] API 返回总数:', dealsResult.data.length)
          console.log('[FeaturedProducts] 有效数据（有product）:', validDeals.length)
          console.log('[FeaturedProducts] 首页显示数量:', displayDeals.length)
          console.log('[FeaturedProducts] 首页显示的商品ID列表:', displayDeals.map((d: any) => d.product_id))
          
          // 【状态修复】只有在请求完成后才设置数据和状态
          setFeaturedDeals(displayDeals)
          setDataState('ready') // 明确标记为 ready，此时才允许判断 data.length
        } else {
          console.log('[FeaturedProducts] no daily deals data or error:', dealsResult.error)
          // 【状态修复】API 返回错误，但请求已完成，设置为 ready（允许判断空数据）
          setFeaturedDeals([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('[FeaturedProducts] 加载数据失败:', error)
        // 【状态修复】请求失败，设置为 error 状态
        setFeaturedDeals([])
        setDataState('error')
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
            {/* 【状态修复】严格按状态渲染：loading → skeleton，ready → 判断数据，error → 错误提示 */}
            {dataState === 'loading' ? (
              <div className="col-span-4 text-center py-8 text-gray-500">加载中...</div>
            ) : dataState === 'error' ? (
              <div className="col-span-4 text-center py-8 text-gray-500">加载失败，请稍后重试</div>
            ) : dataState === 'ready' && featuredDeals.length === 0 ? (
              <div className="col-span-4 text-center py-8 text-gray-500">暂无特价商品，即将上线</div>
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
                    stock={product.stock || 0}
                    status={product.status || 'active'}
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

