'use client'

import ProductCard from '@/components/ProductCard'
import { getProductsByBadge } from '@/data/products'

// 从统一数据源获取产品
const specialOffers = getProductsByBadge('特价').slice(0, 4)
const bestSellers = getProductsByBadge('热销').slice(0, 4)
const newProducts = getProductsByBadge('新品').slice(0, 4)

export default function FeaturedProducts() {
  return (
    <section className="py-12 bg-gray-50">
      <div className="container mx-auto px-4">
        {/* 今日特价 */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">今日特价</h2>
              <p className="text-gray-600">限时优惠，错过再等一年</p>
            </div>
            <a href="/products?filter=special" className="text-blue-600 hover:text-blue-700 font-semibold">
              查看更多 →
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {specialOffers.map((product) => (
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
        </div>

        {/* 热销排行榜 */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">热销排行榜</h2>
              <p className="text-gray-600">最受用户欢迎的产品</p>
            </div>
            <a href="/products?filter=bestseller" className="text-blue-600 hover:text-blue-700 font-semibold">
              查看更多 →
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestSellers.map((product) => (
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
        </div>

        {/* 新品上市 */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">新品上市</h2>
              <p className="text-gray-600">最新发布的硬件产品</p>
            </div>
            <a href="/products?filter=new" className="text-blue-600 hover:text-blue-700 font-semibold">
              查看更多 →
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newProducts.map((product) => (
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
        </div>
      </div>
    </section>
  )
}

