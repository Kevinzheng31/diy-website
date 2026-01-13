'use client'

import { useEffect, useState } from 'react'
import { getProductStats, ProductStats } from '@/lib/supabase/products'
import Link from 'next/link'

export default function AdminPage() {
  const [stats, setStats] = useState<ProductStats>({
    totalProducts: 0,
    totalDeals: 0,
    totalCategories: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true)
        setError(null)
        const data = await getProductStats()
        setStats(data)
      } catch (err: any) {
        console.error('加载统计信息失败:', err)
        setError(err.message || '加载失败')
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-secondary">加载中...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600">加载失败: {error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        <h1 className="section-title text-3xl font-bold mb-8">Admin Dashboard</h1>

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* 商品总数 */}
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div className="card-content">
                <p className="text-sm font-medium text-secondary mb-1">商品总数</p>
                <p className="text-3xl font-bold text-primary">{stats.totalProducts}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
            </div>
          </div>

          {/* 特惠商品数 */}
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div className="card-content">
                <p className="text-sm font-medium text-secondary mb-1">特惠商品</p>
                <p className="text-3xl font-bold text-primary">{stats.totalDeals}</p>
              </div>
              <div className="w-12 h-12 bg-pink-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* 分类数量 */}
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div className="card-content">
                <p className="text-sm font-medium text-secondary mb-1">分类数量</p>
                <p className="text-3xl font-bold text-primary">{stats.totalCategories}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* 快速操作 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
          <h2 className="section-title text-xl font-semibold mb-4">快速操作</h2>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/admin/products"
              className="px-6 py-3 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              商品管理
            </Link>
            <Link
              href="/admin/orders"
              className="px-6 py-3 bg-yellow-600 text-on-dark rounded-lg hover:bg-yellow-700 transition-colors font-semibold"
            >
              📦 订单管理
            </Link>
            <Link
              href="/admin/products/new"
              className="px-6 py-3 bg-green-600 text-on-dark rounded-lg hover:bg-green-700 transition-colors font-semibold"
            >
              ➕ 添加商品
            </Link>
            <Link
              href="/admin/categories"
              className="px-6 py-3 bg-purple-600 text-on-dark rounded-lg hover:bg-purple-700 transition-colors font-semibold"
            >
              📁 分类管理
            </Link>
          </div>
        </div>

        {/* 首页内容管理 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mt-6">
          <h2 className="section-title text-xl font-semibold mb-4">首页内容管理</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link
              href="/admin/home/banners"
              className="px-6 py-4 bg-purple-600 text-on-dark rounded-lg hover:bg-purple-700 transition-colors font-semibold text-center"
            >
              🖼️ 轮播管理
            </Link>
            <Link
              href="/admin/daily-deals"
              className="px-6 py-4 bg-pink-600 text-on-dark rounded-lg hover:bg-pink-700 transition-colors font-semibold text-center"
            >
              🎯 今日特价
            </Link>
            <Link
              href="/admin/home/hot-products"
              className="px-6 py-4 bg-orange-600 text-on-dark rounded-lg hover:bg-orange-700 transition-colors font-semibold text-center"
            >
              🔥 热销产品管理
            </Link>
            <Link
              href="/admin/home/new-products"
              className="px-6 py-4 bg-teal-600 text-on-dark rounded-lg hover:bg-teal-700 transition-colors font-semibold text-center"
            >
              ✨ 新品上市
            </Link>
            <Link
              href="/admin/home/build-recommendations"
              className="px-6 py-4 bg-indigo-600 text-on-dark rounded-lg hover:bg-indigo-700 transition-colors font-semibold text-center"
            >
              🖥️ 装机配置
            </Link>
            <Link
              href="/admin/super-deals"
              className="px-6 py-4 bg-red-600 text-on-dark rounded-lg hover:bg-red-700 transition-colors font-semibold text-center"
            >
              ⭐ 超级特惠
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

