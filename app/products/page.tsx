'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import ProductCard from '@/components/ProductCard'
import FilterDrawer from '@/components/FilterDrawer'
import ActiveFilters from '@/components/ActiveFilters'
// 已替换为数据库数据，保留用于对比学习
// import { getAllProducts } from '@/data/products'
import { filterProducts, extractBrands, extractCategories } from '@/utils/filterProducts'
import { parseFilterParams } from '@/utils/urlParams'
import { transformProduct, SupabaseProduct, NormalizedProduct } from '@/types/product'

function ProductsContent() {
  const searchParams = useSearchParams()
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [allProducts, setAllProducts] = useState<NormalizedProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 从 API 获取产品数据
  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch('/api/products')
        const result = await response.json()

        if (result.error) {
          throw new Error(result.error.message || '获取产品数据失败')
        }

        if (result.data && Array.isArray(result.data)) {
          // 🔍 调试：打印 API 返回的原始数据（前2条）
          console.log('📥 API 返回的原始数据（前2条）:', JSON.stringify(result.data.slice(0, 2), null, 2))
          
          // 转换数据格式
          const transformedProducts = result.data.map(transformProduct)
          
          // 🔍 调试：打印转换后的数据（前2条）
          console.log('📤 转换后的数据（前2条）:', transformedProducts.slice(0, 2).map(p => ({
            id: p.id,
            name: p.name,
            category: p.category
          })))
          
          setAllProducts(transformedProducts)
        } else {
          setAllProducts([])
        }
      } catch (err: any) {
        console.error('获取产品数据失败:', err)
        setError(err.message || '获取产品数据失败，请稍后重试')
        setAllProducts([])
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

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

  // 已替换为数据库数据，保留用于对比学习
  // const allProducts = getAllProducts()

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
    // rating 字段已从数据库中移除，不再使用 minRating 筛选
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
          {/* 页面标题和筛选按钮 */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">所有产品</h1>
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

          {/* 加载状态 */}
          {loading && (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">正在加载产品数据...</p>
            </div>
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
              <p className="text-red-600 text-lg mb-2 font-semibold">加载失败</p>
              <p className="text-red-500 text-sm mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                重新加载
              </button>
            </div>
          )}

          {/* 产品列表 */}
          {!loading && !error && (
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
                </div>
              )}
            </div>
          )}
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

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <ProductsContent />
    </Suspense>
  )
}

