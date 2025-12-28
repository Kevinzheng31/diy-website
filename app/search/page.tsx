'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import ProductCard from '@/components/ProductCard'
import FilterDrawer from '@/components/FilterDrawer'
import ActiveFilters from '@/components/ActiveFilters'
import { getAllProducts } from '@/data/products'
import { filterProducts, extractBrands, extractCategories } from '@/utils/filterProducts'
import { parseFilterParams } from '@/utils/urlParams'
import Link from 'next/link'

function SearchResults() {
  const searchParams = useSearchParams()
  const [isFilterOpen, setIsFilterOpen] = useState(false)

  // 监听来自 Header 的打开筛选 Drawer 事件
  useEffect(() => {
    const handleOpenFilter = () => {
      setIsFilterOpen(true)
    }
    window.addEventListener('openFilterDrawer', handleOpenFilter)
    return () => {
      window.removeEventListener('openFilterDrawer', handleOpenFilter)
    }
  }, [])

  // 从 URL 参数解析筛选条件
  const params = parseFilterParams(searchParams)
  const query = params.q || ''

  // 获取所有产品
  const allProducts = getAllProducts()

  // 计算价格范围（用于滑块）
  const prices = allProducts.map((p) => p.currentPrice)
  const priceRange = prices.length > 0 ? {
    min: Math.floor(Math.min(...prices) / 100) * 100, // 向下取整到百位
    max: Math.ceil(Math.max(...prices) / 100) * 100 // 向上取整到百位
  } : { min: 0, max: 10000 }

  // 应用筛选
  const filteredProducts = filterProducts(allProducts, {
    query: params.q,
    minPrice: params.min,
    maxPrice: params.max,
    categories: params.category,
    brands: params.brand,
    badges: params.badge,
    minRating: params.rating,
    inStock: params.inStock === 'true',
    sort: params.sort as any
  })

  // 从所有产品中提取可用的分类和品牌
  const availableCategories = extractCategories(allProducts)
  const availableBrands = extractBrands(allProducts)

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          {/* 搜索标题和筛选按钮 */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {query ? `搜索"${query}"` : '搜索产品'}
              </h1>
              <p className="text-gray-600">
                {filteredProducts.length > 0 ? (
                  <>共找到 <span className="font-semibold text-blue-600">{filteredProducts.length}</span> 个商品</>
                ) : (
                  <>未找到相关商品</>
                )}
              </p>
            </div>
            <button
              onClick={() => setIsFilterOpen(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
            >
              <span className="text-lg">🎛</span>
              高级筛选
            </button>
          </div>

          {/* 已应用的筛选标签 */}
          <ActiveFilters />

          {/* 搜索结果 */}
          <div>
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product) => (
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
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
                <svg
                  className="w-24 h-24 mx-auto mb-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <p className="text-gray-600 text-lg mb-2">未找到匹配的产品</p>
                <p className="text-gray-500 text-sm mb-4">尝试更换关键词或筛选条件</p>
                <Link
                  href="/"
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                >
                  返回首页
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 筛选 Drawer */}
      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        availableCategories={availableCategories}
        availableBrands={availableBrands}
        priceRange={priceRange}
      />
    </>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <SearchResults />
    </Suspense>
  )
}

