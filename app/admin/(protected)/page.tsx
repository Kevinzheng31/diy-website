'use client'

import { useEffect, useState } from 'react'
import { getProductStats, ProductStats } from '@/lib/supabase/products'
import Link from 'next/link'
import { useI18n } from '@/components/i18n'

export default function AdminPage() {
  const { t } = useI18n()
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
        setError(err.message || 'Load failed')
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen surface-variant flex items-center justify-center">
        <p className="text-secondary">Loading...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen surface-variant p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        <h1 className="section-title text-3xl font-bold mb-8">{t('admin.dashboard')}</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
            <p className="text-sm font-medium text-secondary mb-1">Products</p>
            <p className="text-3xl font-bold text-primary">{stats.totalProducts}</p>
          </div>
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
            <p className="text-sm font-medium text-secondary mb-1">Deals</p>
            <p className="text-3xl font-bold text-primary">{stats.totalDeals}</p>
          </div>
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
            <p className="text-sm font-medium text-secondary mb-1">Categories</p>
            <p className="text-3xl font-bold text-primary">{stats.totalCategories}</p>
          </div>
        </div>

        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mb-6">
          <h2 className="section-title text-xl font-semibold mb-4">{t('admin.quickActions')}</h2>
          <div className="flex flex-wrap gap-4">
            <Link href="/admin/products" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold">{t('admin.products')}</Link>
            <Link href="/admin/orders" className="px-6 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 font-semibold">{t('admin.orders')}</Link>
            <Link href="/admin/products/new" className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold">{t('admin.newProduct')}</Link>
            <Link href="/admin/categories" className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold">{t('admin.categories')}</Link>
            <Link href="/admin/language" className="px-6 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-800 font-semibold">{t('admin.language')}</Link>
          </div>
        </div>

        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
          <h2 className="section-title text-xl font-semibold mb-4">{t('admin.contentManagement')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link href="/admin/home/banners" className="px-6 py-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold text-center">Banners</Link>
            <Link href="/admin/daily-deals" className="px-6 py-4 bg-pink-600 text-white rounded-lg hover:bg-pink-700 font-semibold text-center">Daily Deals</Link>
            <Link href="/admin/home/hot-products" className="px-6 py-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-semibold text-center">Hot Products</Link>
            <Link href="/admin/home/new-products" className="px-6 py-4 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold text-center">New Products</Link>
            <Link href="/admin/pc-builds" className="px-6 py-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold text-center">Build Recommendations</Link>
            <Link href="/admin/super-deals" className="px-6 py-4 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold text-center">Super Deals</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

