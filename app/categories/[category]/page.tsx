'use client'

import { Suspense, useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import ProductCard from '@/components/ProductCard'
import FilterDrawer from '@/components/FilterDrawer'
import ActiveFilters from '@/components/ActiveFilters'
import { getProductsByCategory } from '@/data/products'
import { getCategoryByRoute } from '@/data/categoryMapping'
import { filterProducts, extractBrands } from '@/utils/filterProducts'
import { parseFilterParams } from '@/utils/urlParams'
import Link from 'next/link'

function CategoryContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const categoryRoute = params.category as string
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

  // 1. 先检查分类是否存在
  const categoryInfo = getCategoryByRoute(categoryRoute)

  // 2. 如果分类不存在，显示 404 页面
  if (!categoryInfo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">分类不存在</h2>
          <p className="text-gray-600 mb-8">抱歉，您访问的分类页面不存在。</p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
          >
            返回首页
          </Link>
        </div>
      </div>
    )
  }

  // 从 URL 参数解析筛选条件
  const filterParams = parseFilterParams(searchParams)

  // 3. 获取该分类下的所有产品（基础数据）
  const allProductsInCategory = getProductsByCategory(categoryInfo.dataSourceName)

  // 计算价格范围（用于滑块）
  const prices = allProductsInCategory.map((p) => p.currentPrice)
  const priceRange = prices.length > 0 ? {
    min: Math.floor(Math.min(...prices) / 100) * 100,
    max: Math.ceil(Math.max(...prices) / 100) * 100
  } : { min: 0, max: 10000 }

  // 应用筛选
  const filteredProducts = filterProducts(allProductsInCategory, {
    query: filterParams.q,
    minPrice: filterParams.min,
    maxPrice: filterParams.max,
    categories: filterParams.category,
    brands: filterParams.brand,
    badges: filterParams.badge,
    minRating: filterParams.rating,
    inStock: filterParams.inStock === 'true',
    sort: filterParams.sort as any
  })

  // 从当前分类的产品中提取可用的品牌
  const availableBrands = extractBrands(allProductsInCategory)
  // 分类页面不显示分类筛选（已经在特定分类中）
  const availableCategories: string[] = []

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          {/* 分类标题和筛选按钮 */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <span className="text-4xl">{categoryInfo.icon}</span>
                <h1 className="text-4xl font-bold text-gray-900">{categoryInfo.displayName}</h1>
              </div>
              <p className="text-gray-600">
                共找到 <span className="font-semibold text-blue-600">{filteredProducts.length}</span> 个产品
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

          {/* 产品列表 */}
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
                <p className="text-gray-500 text-sm mb-4">尝试调整筛选条件</p>
                <p className="text-gray-500 text-sm">该分类下暂无产品</p>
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

export default function CategoryPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <CategoryContent />
    </Suspense>
  )
}

