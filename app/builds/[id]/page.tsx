'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { getBuildById } from '@/data/recommendedBuilds'
import { formatPriceUSD } from '@/utils/price'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { buildIdToCartId } from '@/utils/buildCartMapping'

export default function BuildDetailPage() {
  const params = useParams()
  const router = useRouter()
  const buildId = params.id as string
  const build = getBuildById(buildId)
  const { addToCart, isHydrated } = useCart()
  const requireAuth = useRequireAuth()
  const [showToast, setShowToast] = useState(false)

  // Toast 自动消失
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  // 处理加入购物车（统一SKU抽象）
  const handleAddToCart = () => {
    if (!build) return
    requireAuth(() => {
      try {
        const cartId = buildIdToCartId(build.id)
        // 构建display快照
        const display = {
          name: build.name || `整机配置 ${build.id}`,
          image_url: build.components[0]?.image,  // 使用第一个组件的图片
          specs: {
            cpu: build.components.find(c => c.type === 'CPU')?.name,
            gpu: build.components.find(c => c.type === 'GPU')?.name,
            motherboard: build.components.find(c => c.type === 'Motherboard')?.name,
            // ... 其他组件
          },
          source_label: '推荐配置'
        }
        // 传递SKU信息、价格快照和展示快照
        addToCart('build', cartId, build.totalPrice, display)
        setShowToast(true)
      } catch (error) {
        console.error('Failed to add build to cart:', error)
      }
    })
  }

  // 处理立即购买（统一SKU抽象）
  const handleBuyNow = () => {
    if (!build) return
    requireAuth(() => {
      try {
        const cartId = buildIdToCartId(build.id)
        // 构建display快照
        const display = {
          name: build.name || `整机配置 ${build.id}`,
          image_url: build.components[0]?.image,
          specs: {
            cpu: build.components.find(c => c.type === 'CPU')?.name,
            gpu: build.components.find(c => c.type === 'GPU')?.name,
            motherboard: build.components.find(c => c.type === 'Motherboard')?.name,
          },
          source_label: '推荐配置'
        }
        // 传递SKU信息、价格快照和展示快照
        addToCart('build', cartId, build.totalPrice, display)
        // 延迟跳转，确保购物车已更新
        setTimeout(() => {
          router.push('/checkout')
        }, 100)
      } catch (error) {
        console.error('Failed to add build to cart:', error)
      }
    })
  }

  // 如果找不到配置，显示 404
  if (!build) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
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
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">配置不存在</h1>
              <p className="text-gray-600 mb-6">抱歉，找不到该配置方案</p>
              <Link
                href="/builds"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                返回配置列表
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* 返回按钮 */}
          <div className="mb-6">
            <Link
              href="/build-center/recommended"
              className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              返回装机中心
            </Link>
          </div>

          {/* 配置头部 */}
          <div className="bg-white rounded-lg border border-gray-200 p-8 mb-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* 图片 */}
              <div className="w-full md:w-1/2">
                <div className="relative h-64 bg-gray-100 rounded-lg overflow-hidden">
                  <div
                    className="w-full h-full bg-cover bg-center"
                    style={{ backgroundImage: `url(${build.image})` }}
                  />
                </div>
              </div>

              {/* 基本信息 */}
              <div className="w-full md:w-1/2">
                <div className="mb-4">
                  <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold mb-2">
                    {build.priceRange}
                  </span>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{build.name}</h1>
                  <p className="text-gray-600">{build.scenario}</p>
                </div>

                {/* 总价 */}
                <div className="mb-6 p-4 bg-red-50 rounded-lg border border-red-200">
                  <p className="text-sm text-gray-600 mb-1">预估总价</p>
                  <p className="text-4xl font-bold text-red-600">
                    {formatPriceUSD(build.totalPrice)}
                  </p>
                </div>

                {/* 描述 */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-2">配置说明</h3>
                  <p className="text-gray-700 leading-relaxed">{build.description}</p>
                </div>
              </div>
            </div>
          </div>

          {/* 详细配置 */}
          <div className="bg-white rounded-lg border border-gray-200 p-8 mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">详细配置清单</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start border-b border-gray-100 pb-4">
                  <span className="text-gray-600 w-24 flex-shrink-0 font-medium">CPU：</span>
                  <span className="text-gray-900 flex-1">{build.components.cpu}</span>
                </div>
                <div className="flex items-start border-b border-gray-100 pb-4">
                  <span className="text-gray-600 w-24 flex-shrink-0 font-medium">显卡：</span>
                  <span className="text-gray-900 flex-1">{build.components.gpu}</span>
                </div>
                <div className="flex items-start border-b border-gray-100 pb-4">
                  <span className="text-gray-600 w-24 flex-shrink-0 font-medium">内存：</span>
                  <span className="text-gray-900 flex-1">{build.components.memory}</span>
                </div>
                <div className="flex items-start">
                  <span className="text-gray-600 w-24 flex-shrink-0 font-medium">存储：</span>
                  <span className="text-gray-900 flex-1">{build.components.storage}</span>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start border-b border-gray-100 pb-4">
                  <span className="text-gray-600 w-24 flex-shrink-0 font-medium">主板：</span>
                  <span className="text-gray-900 flex-1">{build.components.motherboard}</span>
                </div>
                <div className="flex items-start border-b border-gray-100 pb-4">
                  <span className="text-gray-600 w-24 flex-shrink-0 font-medium">电源：</span>
                  <span className="text-gray-900 flex-1">{build.components.power}</span>
                </div>
                <div className="flex items-start">
                  <span className="text-gray-600 w-24 flex-shrink-0 font-medium">机箱：</span>
                  <span className="text-gray-900 flex-1">{build.components.case}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 购买按钮 */}
          {isHydrated && (
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleAddToCart}
                  className="flex-1 px-6 py-3 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors relative"
                >
                  加入购物车
                  {/* Toast 提示 */}
                  {showToast && (
                    <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg text-sm whitespace-nowrap z-10 animate-fade-in">
                      已加入购物车 ✓
                    </div>
                  )}
                </button>
                <button
                  onClick={handleBuyNow}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  立即购买
                </button>
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href="/build-center/recommended"
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center"
            >
              返回装机中心
            </Link>
            <Link
              href="/"
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center"
            >
              返回首页
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

