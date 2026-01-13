'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import ProductCard from '@/components/ProductCard'

// 统一的产品数据类型（适配不同数据源）
interface DealProduct {
  id: string
  name: string
  image: string
  originalPrice: number
  currentPrice: number
  badge?: string
  link: string
  stock?: number  // P0修复：库存数量
  status?: string  // P0修复：商品状态
  derived_status?: 'on_shelf' | 'sold_out' | 'off_shelf'  // P0修复：统一状态模型，唯一计算来源
}

type SectionType = 'today' | 'hot' | 'new' | 'super' | 'all'

function DealsContent() {
  const searchParams = useSearchParams()
  const [products, setProducts] = useState<DealProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 【架构修复】完全由 URL 参数驱动，不使用 state 管理 activeSection
  // 直接从 URL 读取，确保刷新后状态保持一致
  const activeSection: SectionType = (() => {
    const from = searchParams.get('from')
    if (from === 'today') return 'today'
    if (from === 'hot') return 'hot'
    if (from === 'new') return 'new'
    if (from === 'super') return 'super'
    return 'all'
  })()

  // 根据 URL 参数加载对应的数据源
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true)
        setError(null)

        let apiUrl = ''
        let dataTransformer: (data: any[]) => DealProduct[] = () => []

        switch (activeSection) {
          case 'today':
            apiUrl = '/api/home/daily-deals'
            dataTransformer = (data: any[]) => {
              // API 已经过滤了 is_active=true 和时间，并按 order_index 排序
              // 这里只需要：1) 过滤掉没有 product 的项，2) 转换为显示格式
              const validDeals = data.filter((item: any) => item.product && item.product.id)
              
              console.log('[DealsPage-today] API 返回总数:', data.length)
              console.log('[DealsPage-today] 有效数据（有product）:', validDeals.length)
              console.log('[DealsPage-today] 查看更多页显示的商品ID列表:', validDeals.map((item: any) => item.product.id))
              
              return validDeals.map((item: any) => ({
                id: item.product.id,
                name: item.product.name,
                image: item.product.image_url || '',
                originalPrice: item.product.price_original || 0,
                currentPrice: item.product.price_current || 0,
                badge: '特价',
                link: `/products/${item.product.id}`,
              }))
            }
            break

          case 'hot':
            apiUrl = '/api/home/hot-products'
            dataTransformer = (data: any[]) => {
              // API 已经过滤了 is_active=true，并按 order_index 排序
              // 这里只需要：1) 过滤掉没有 product 的项，2) 转换为显示格式
              const validProducts = data.filter((item: any) => item.product && item.product.id)
              
              console.log('[DealsPage-hot] API 返回总数:', data.length)
              console.log('[DealsPage-hot] 有效数据（有product）:', validProducts.length)
              console.log('[DealsPage-hot] 查看更多页显示的商品ID列表:', validProducts.map((item: any) => item.product.id))
              
              return validProducts.map((item: any) => ({
                id: item.product.id,
                name: item.product.name,
                image: item.product.image_url || '',
                originalPrice: item.product.price_original || 0,
                currentPrice: item.product.price_current || 0,
                badge: '热销',
                link: `/products/${item.product.id}`,
              }))
            }
            break

          case 'new':
            apiUrl = '/api/home/new-products'
            dataTransformer = (data: any[]) => {
              return data
                .filter((item: any) => item.product && item.product.id)
                .map((item: any) => ({
                  id: item.product.id,
                  name: item.product.name,
                  image: item.product.image_url || '',
                  originalPrice: item.product.price_original || 0,
                  currentPrice: item.product.price_current || 0,
                  badge: '新品',
                  link: `/products/${item.product.id}`,
                }))
            }
            break

          case 'super':
            apiUrl = '/api/deals'
            dataTransformer = (data: any[]) => {
              // P0修复：只处理derived_status != 'off_shelf'的商品（超级特惠模块独立规则）
              return data
                .filter((item: any) => {
                  const derivedStatus = item.derived_status || 
                    (item.status === 'off_shelf' ? 'off_shelf' : 
                     (item.status === 'on_shelf' && (item.stock || 0) <= 0 ? 'sold_out' : 'on_shelf'))
                  return derivedStatus !== 'off_shelf'
                })
                .map((item: any) => {
                  const finalDealPrice = item.deal_price || 
                    (item.discount_percent 
                      ? item.original_price * (1 - item.discount_percent / 100)
                      : item.original_price)
                  
                  let badge = '特惠'
                  if (item.deal_type === 'used') badge = '二手'
                  else if (item.deal_type === 'like_new') badge = '基本全新'
                  else if (item.deal_type === 'new_deal') badge = '全新特惠'

                  return {
                    id: item.id,
                    name: item.title,
                    image: item.cover_image || '',
                    originalPrice: item.original_price,
                    currentPrice: finalDealPrice,
                    badge,
                    link: `/deals/${item.id}`,
                    stock: Number(item.stock) || 0,  // P0修复：统一转换为数字
                    status: item.status || 'off_shelf',  // P0修复：传递商品状态
                    derived_status: item.derived_status || 
                      (item.status === 'off_shelf' ? 'off_shelf' : 
                       (item.status === 'on_shelf' && (Number(item.stock) || 0) <= 0 ? 'sold_out' : 'on_shelf')),  // P0修复：确保derived_status存在
                  }
                })
            }
            break

          case 'all':
          default:
            // 全部：合并所有数据源
            apiUrl = ''
            break
        }

        if (activeSection === 'all') {
          // 全部：加载所有数据源并合并
          const [todayRes, hotRes, newRes, superRes] = await Promise.all([
            fetch('/api/home/daily-deals', { cache: 'no-store' }),
            fetch('/api/home/hot-products', { cache: 'no-store' }),
            fetch('/api/home/new-products', { cache: 'no-store' }),
            fetch('/api/deals', { cache: 'no-store' }),
          ])

          const [todayData, hotData, newData, superData] = await Promise.all([
            todayRes.json(),
            hotRes.json(),
            newRes.json(),
            superRes.json(),
          ])

          const allProducts: DealProduct[] = []

          // 今日特价
          if (todayData.data && Array.isArray(todayData.data)) {
            const validTodayDeals = todayData.data.filter((item: any) => item.product && item.product.id)
            console.log('[DealsPage-all] 今日特价有效数据:', validTodayDeals.length)
            validTodayDeals.forEach((item: any) => {
              allProducts.push({
                id: item.product.id,
                name: item.product.name,
                image: item.product.image_url || '',
                originalPrice: item.product.price_original || 0,
                currentPrice: item.product.price_current || 0,
                badge: '特价',
                link: `/products/${item.product.id}`,
              })
            })
          }

          // 热销产品
          if (hotData.data && Array.isArray(hotData.data)) {
            const validHotProducts = hotData.data.filter((item: any) => item.product && item.product.id)
            console.log('[DealsPage-all] 热销产品有效数据:', validHotProducts.length)
            validHotProducts.forEach((item: any) => {
              allProducts.push({
                id: item.product.id,
                name: item.product.name,
                image: item.product.image_url || '',
                originalPrice: item.product.price_original || 0,
                currentPrice: item.product.price_current || 0,
                badge: '热销',
                link: `/products/${item.product.id}`,
              })
            })
          }

          // 新品上市
          if (newData.data && Array.isArray(newData.data)) {
            newData.data
              .filter((item: any) => item.product && item.product.id)
              .forEach((item: any) => {
                allProducts.push({
                  id: item.product.id,
                  name: item.product.name,
                  image: item.product.image_url || '',
                  originalPrice: item.product.price_original || 0,
                  currentPrice: item.product.price_current || 0,
                  badge: '新品',
                  link: `/products/${item.product.id}`,
                })
              })
          }

          // 超级特惠
          if (superData.data && Array.isArray(superData.data)) {
            superData.data
              .filter((item: any) => {
                // P0修复：只处理derived_status != 'off_shelf'的商品（超级特惠模块独立规则）
                const derivedStatus = item.derived_status || 
                  (item.status === 'off_shelf' ? 'off_shelf' : 
                   (item.status === 'on_shelf' && (Number(item.stock) || 0) <= 0 ? 'sold_out' : 'on_shelf'))
                return derivedStatus !== 'off_shelf'
              })
              .forEach((item: any) => {
                const finalDealPrice = item.deal_price || 
                  (item.discount_percent 
                    ? item.original_price * (1 - item.discount_percent / 100)
                    : item.original_price)
                
                let badge = '特惠'
                if (item.deal_type === 'used') badge = '二手'
                else if (item.deal_type === 'like_new') badge = '基本全新'
                else if (item.deal_type === 'new_deal') badge = '全新特惠'

                allProducts.push({
                  id: item.id,
                  name: item.title,
                  image: item.cover_image || '',
                  originalPrice: item.original_price,
                  currentPrice: finalDealPrice,
                  badge,
                  link: `/deals/${item.id}`,
                  stock: Number(item.stock) || 0,  // P0修复：统一转换为数字
                  status: item.status || 'off_shelf',  // P0修复：传递商品状态
                  derived_status: item.derived_status || 
                    (item.status === 'off_shelf' ? 'off_shelf' : 
                     (item.status === 'on_shelf' && (Number(item.stock) || 0) <= 0 ? 'sold_out' : 'on_shelf')),  // P0修复：确保derived_status存在
                })
              })
          }

          // 去重：同一商品只保留一个
          const productMap = new Map<string, DealProduct>()
          allProducts.forEach((product) => {
            if (!productMap.has(product.id)) {
              productMap.set(product.id, product)
            }
          })

          setProducts(Array.from(productMap.values()))
        } else {
          // 单个专区：加载对应数据源
          const response = await fetch(apiUrl, { cache: 'no-store' })
          const result = await response.json()

          if (result.error) {
            throw new Error(result.error || '加载失败')
          }

          if (!result.data || !Array.isArray(result.data)) {
            setProducts([])
            return
          }

          const transformedProducts = dataTransformer(result.data)
          setProducts(transformedProducts)
        }
      } catch (err: any) {
        console.error('[DealsPage] 加载失败:', err)
        setError(err.message || '加载失败，请稍后重试')
        setProducts([])
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [activeSection])

  // 获取当前专区的标题和描述
  const getSectionInfo = () => {
    switch (activeSection) {
      case 'today':
        return { title: '今日特价', subtitle: '限时优惠，错过再等一年' }
      case 'hot':
        return { title: '热销产品', subtitle: '最受欢迎的产品推荐' }
      case 'new':
        return { title: '新品上市', subtitle: '最新上架的产品推荐' }
      case 'super':
        return { title: '超级特惠', subtitle: '精选二手 / 开箱 / 全新特价，性价比爆表！' }
      case 'all':
      default:
        return { title: '全部特惠', subtitle: '所有特惠商品一览' }
    }
  }

  const sectionInfo = getSectionInfo()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Banner */}
        <div className="deals-banner">
          <div className="deals-banner-content">
            <div className="deals-banner-text">
              <h1 className="deals-banner-title">🔥 {sectionInfo.title}</h1>
              <p className="deals-banner-subtitle">
                {sectionInfo.subtitle}
              </p>
              <a 
                href="#deals-list" 
                className="deals-button"
                onClick={(e) => {
                  e.preventDefault()
                  const element = document.getElementById('deals-list')
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                }}
              >
                👉 立即查看
              </a>
            </div>
            <div className="deals-banner-icon">
              <svg
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
              >
                <rect
                  x="20"
                  y="30"
                  width="60"
                  height="50"
                  rx="4"
                  fill="rgba(255, 255, 255, 0.3)"
                  stroke="rgba(255, 255, 255, 0.6)"
                  strokeWidth="2"
                />
                <line
                  x1="50"
                  y1="30"
                  x2="50"
                  y2="80"
                  stroke="rgba(255, 255, 255, 0.6)"
                  strokeWidth="2"
                />
                <line
                  x1="20"
                  y1="55"
                  x2="80"
                  y2="55"
                  stroke="rgba(255, 255, 255, 0.6)"
                  strokeWidth="2"
                />
                <path
                  d="M 50 30 Q 45 25 40 30 Q 45 35 50 30 Q 55 35 60 30 Q 55 25 50 30"
                  fill="rgba(255, 255, 255, 0.5)"
                  stroke="rgba(255, 255, 255, 0.7)"
                  strokeWidth="1.5"
                />
                <path
                  d="M 35 45 L 45 45 L 40 60 L 55 60 L 50 75 L 65 45 L 55 45 L 60 30 L 45 30 Z"
                  fill="rgba(255, 255, 255, 0.8)"
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* 加载状态 */}
        {loading && (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">正在加载商品...</p>
          </div>
        )}

        {/* 商品列表或空状态 */}
        {!loading && !error && (
          <>
            {products.length > 0 ? (
              <div id="deals-list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    name={product.name}
                    image={product.image}
                    originalPrice={product.originalPrice}
                    currentPrice={product.currentPrice}
                    reviews={0}
                    badge={product.badge}
                    link={product.link}
                    dealMode={true}
                    stock={product.stock}
                    status={product.status}
                    derived_status={product.derived_status}
                  />
                ))}
              </div>
            ) : (
              <div className="max-w-md mx-auto text-center py-16 px-6 bg-gradient-to-br from-indigo-50 via-pink-50 to-cyan-50 rounded-xl border border-indigo-100 shadow-sm">
                <div className="text-6xl mb-4">🎁</div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-3">
                  暂无商品
                </h2>
                <p className="text-gray-600 text-base">
                  新的商品上线后会第一时间出现在这里。
                </p>
              </div>
            )}
          </>
        )}

        {/* 错误状态 */}
        {error && !loading && (
          <div className="text-center py-12 bg-red-50 rounded-lg border border-red-200">
            <svg
              className="w-24 h-24 mx-auto mb-4 text-red-400"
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
            <p className="text-red-600 text-lg mb-2">加载失败</p>
            <p className="text-red-500 text-sm">{error}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function DealsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    }>
      <DealsContent />
    </Suspense>
  )
}
