'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import type { NewProduct } from '@/types/homeContent'

type DataState = 'loading' | 'ready' | 'error'

/**
 * 新品上市组件
 * 用于首页展示新品上市列表
 */
export default function NewProducts() {
  const [newProducts, setNewProducts] = useState<NewProduct[]>([])
  const [dataState, setDataState] = useState<DataState>('loading')

  // 加载数据
  useEffect(() => {
    async function loadData() {
      try {
        // 【状态修复】明确设置为 loading，禁止在 loading 期间判断 data.length
        setDataState('loading')
        setNewProducts([]) // 重置数据，避免显示旧数据
        
        // 禁用缓存，确保每次请求都获取最新数据
        // 使用 cache: 'no-store' 确保每次请求都从服务器获取最新数据
        const response = await fetch('/api/home/new-products', {
          cache: 'no-store'
        })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          console.log("🆕 新品上市 API 返回：", result.data)
          console.log("🆕 新品上市数量：", result.data.length)
          // 确保使用完整的数组，不进行任何裁剪
          // 直接设置所有返回的数据，不进行 slice、limit 等操作
          
          // 【状态修复】只有在请求完成后才设置数据和状态
          setNewProducts(result.data)
          setDataState('ready') // 明确标记为 ready，此时才允许判断 data.length
        } else {
          console.warn("🆕 新品上市 API 返回数据为空或格式错误:", result.error)
          // 【状态修复】API 返回错误，但请求已完成，设置为 ready（允许判断空数据）
          setNewProducts([])
          setDataState('ready')
        }
      } catch (error) {
        console.error('加载新品上市失败:', error)
        // 【状态修复】请求失败，设置为 error 状态
        setNewProducts([])
        setDataState('error')
      }
    }

    loadData()
  }, [])

  // 【架构修复】始终渲染区块结构，即使没有数据也显示标题和占位内容
  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">新品上市</h2>
            <p className="text-gray-600">最新上架的产品推荐</p>
          </div>
          {dataState === 'ready' && newProducts.length > 0 && (
            <Link 
              href="/deals?from=new" 
              className="text-blue-600 hover:text-blue-700 font-semibold"
            >
              查看更多 →
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* 【状态修复】严格按状态渲染：loading → skeleton，ready → 判断数据，error → 错误提示 */}
          {dataState === 'loading' ? (
            <div className="col-span-4 text-center py-8 text-gray-500">加载中...</div>
          ) : dataState === 'error' ? (
            <div className="col-span-4 text-center py-8 text-gray-500">加载失败，请稍后重试</div>
          ) : dataState === 'ready' && newProducts.length === 0 ? (
            <div className="col-span-4 text-center py-8 text-gray-500">暂无新品，即将上线</div>
          ) : (
            newProducts.map((newProduct, index) => {
              const product = newProduct.product
              // 如果 product 为空，记录警告但不渲染，确保其他商品正常显示
              if (!product) {
                console.warn(`[NewProducts] 第 ${index + 1} 个新品的商品信息为空，ID: ${newProduct.id}`)
                return null
              }

              return (
                <ProductCard
                  key={newProduct.id}
                  id={product.id}
                  name={product.name}
                  image={product.image_url || ''}
                  originalPrice={product.price_original || 0}
                  currentPrice={product.price_current || 0}
                  reviews={0}
                  badge="新品"
                  link={`/products/${product.id}`}
                  stock={product.stock || 0}
                  status={product.status || 'active'}
                />
              )
            })
          )}
        </div>
      </div>
    </section>
  )
}

