'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import type { HotProduct } from '@/types/homeContent'

/**
 * 热销产品组件
 * 用于首页展示热销产品列表
 */
export default function HotProducts() {
  const [hotProducts, setHotProducts] = useState<HotProduct[]>([])
  const [loading, setLoading] = useState(true)

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        // 禁用缓存，确保每次请求都获取最新数据
        // 使用 cache: 'no-store' 确保每次请求都从服务器获取最新数据
        const response = await fetch('/api/home/hot-products', {
          cache: 'no-store'
        })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          console.log("🔥 热销产品 API 返回：", result.data)
          console.log("🔥 热销产品数量：", result.data.length)
          // 确保使用完整的数组，不进行任何裁剪
          // 直接设置所有返回的数据，不进行 slice、limit 等操作
          setHotProducts(result.data)
        } else {
          console.warn("🔥 热销产品 API 返回数据为空或格式错误:", result.error)
          setHotProducts([])
        }
      } catch (error) {
        console.error('加载热销产品失败:', error)
        setHotProducts([])
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // 如果没有数据，不显示组件
  if (loading) {
    return null // 或者显示加载状态
  }

  if (hotProducts.length === 0) {
    return null // 空状态：不显示组件
  }

  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">热销产品</h2>
            <p className="text-gray-600">最受欢迎的产品推荐</p>
          </div>
          <Link 
            href="/deals?from=hot" 
            className="text-blue-600 hover:text-blue-700 font-semibold"
          >
            查看更多 →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {hotProducts.map((hotProduct, index) => {
            const product = hotProduct.product
            // 如果 product 为空，记录警告但不渲染，确保其他商品正常显示
            if (!product) {
              console.warn(`[HotProducts] 第 ${index + 1} 个热销产品的商品信息为空，ID: ${hotProduct.id}`)
              return null
            }

            return (
              <ProductCard
                key={hotProduct.id}
                id={product.id}
                name={product.name}
                image={product.image_url || ''}
                originalPrice={product.price_original || 0}
                currentPrice={product.price_current || 0}
                reviews={0}
                badge="热销"
                link={`/products/${product.id}`}
              />
            )
          })}
        </div>
      </div>
    </section>
  )
}

