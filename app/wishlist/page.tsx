'use client'

import { useState, useEffect } from 'react'
import { useWishlist } from '@/hooks/useWishlist'
import { loadProducts } from '@/utils/productLoader'
import { NormalizedProduct } from '@/types/product'
import ProductCard from '@/components/ProductCard'

export default function WishlistPage() {
  const { wishlist, isHydrated } = useWishlist()
  const [products, setProducts] = useState<NormalizedProduct[]>([])
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)

  // 根据收藏列表获取商品数据（从数据库或 mock 数据）
  useEffect(() => {
    if (!isHydrated) {
      setIsLoadingProducts(false)
      return
    }

    async function fetchProducts() {
      try {
        setIsLoadingProducts(true)
        
        if (wishlist.length > 0) {
          // wishlist 中已经是字符串 ID，直接使用（支持 UUID 字符串和数字字符串）
          const productIds: (string | number)[] = wishlist.map(id => {
            // 尝试转换为数字，如果失败则保留为字符串（UUID）
            const numId = parseInt(id, 10)
            return isNaN(numId) ? id : numId
          })

          if (productIds.length > 0) {
            // 批量加载产品（优先从数据库，fallback 到 mock）
            const loadedProducts = await loadProducts(productIds)
            setProducts(loadedProducts)
          } else {
            setProducts([])
          }
        } else {
          setProducts([])
        }
      } catch (error) {
        console.error('Failed to load wishlist products:', error)
        setProducts([])
      } finally {
        setIsLoadingProducts(false)
      }
    }

    fetchProducts()
  }, [wishlist, isHydrated])

  if (!isHydrated || isLoadingProducts) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <p className="text-gray-600">加载中...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">我的收藏</h1>

        {products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-10 h-10 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">你还没有收藏任何商品</h2>
            <p className="text-gray-600 mb-6">
              浏览商品时，点击星星图标即可收藏喜欢的商品
            </p>
            <a
              href="/products"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              去逛逛
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
