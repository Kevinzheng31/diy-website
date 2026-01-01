'use client'

import { useState, useEffect } from 'react'
import ProductCard from '@/components/ProductCard'
import { transformProduct, SupabaseProduct, NormalizedProduct } from '@/types/product'

type DealCondition = 'used' | 'like_new' | 'new' | 'all'

export default function DealsPage() {
  const [activeTab, setActiveTab] = useState<DealCondition>('all')
  const [products, setProducts] = useState<NormalizedProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 加载特惠商品
  useEffect(() => {
    async function loadDealProducts() {
      try {
        setLoading(true)
        setError(null)

        // 构建查询URL
        let url = '/api/products/deals'
        if (activeTab !== 'all') {
          url += `?condition=${activeTab}`
        }

        const response = await fetch(url)
        const result = await response.json()

        if (result.error) {
          setError(result.error.message || '加载失败')
          setProducts([])
          return
        }

        const dbProducts = (result.data || []) as SupabaseProduct[]
        const normalizedProducts = dbProducts.map(transformProduct)
        setProducts(normalizedProducts)
      } catch (err) {
        console.error('Failed to load deal products:', err)
        setError('加载失败，请稍后重试')
        setProducts([])
      } finally {
        setLoading(false)
      }
    }

    loadDealProducts()
  }, [activeTab])

  const tabs = [
    { id: 'all' as DealCondition, label: '全部', count: null },
    { id: 'used' as DealCondition, label: '二手', count: null },
    { id: 'like_new' as DealCondition, label: '基本全新', count: null },
    { id: 'new' as DealCondition, label: '全新特惠', count: null },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 炫酷 Banner */}
        <div className="deals-banner">
          <div className="deals-banner-content">
            <div className="deals-banner-text">
              <h1 className="deals-banner-title">🔥 超级特惠</h1>
              <p className="deals-banner-subtitle">
                精选二手 / 开箱 / 全新特价<br />
                性价比爆表！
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
                👉 立即查看特惠
              </a>
            </div>
            <div className="deals-banner-icon">
              <svg
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
              >
                {/* 礼物盒 */}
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
                {/* 礼物带 */}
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
                {/* 蝴蝶结 */}
                <path
                  d="M 50 30 Q 45 25 40 30 Q 45 35 50 30 Q 55 35 60 30 Q 55 25 50 30"
                  fill="rgba(255, 255, 255, 0.5)"
                  stroke="rgba(255, 255, 255, 0.7)"
                  strokeWidth="1.5"
                />
                {/* 闪电折扣图标 */}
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

        {/* Tab 分类 */}
        <div className="mb-6 border-b border-gray-200">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-semibold text-sm whitespace-nowrap transition-colors border-b-2 ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 加载状态 */}
        {loading && (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">正在加载特惠商品...</p>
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
                    rating={product.rating}
                    reviews={product.reviews}
                    badge={product.badge}
                    link={`/products/${product.id}`}
                    dealMode={true}
                    condition={product.condition}
                  />
                ))}
              </div>
            ) : (
              <div className="max-w-md mx-auto text-center py-16 px-6 bg-gradient-to-br from-indigo-50 via-pink-50 to-cyan-50 rounded-xl border border-indigo-100 shadow-sm">
                <div className="text-6xl mb-4">🎁</div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-3">
                  暂无特惠商品
                </h2>
                <p className="text-gray-600 text-base">
                  新的优惠上线后会第一时间出现在这里。
                </p>
              </div>
            )}
          </>
        )}

        {/* 错误状态 - 仅在真正的API错误时显示 */}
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

