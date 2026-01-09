'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * 此页面已废弃
 * 热销产品管理功能已迁移至 /admin/home/hot-products
 * 自动重定向到新页面
 */
export default function BestSellersPage() {
  const router = useRouter()

  useEffect(() => {
    // 自动重定向到新的热销产品管理页面
    router.replace('/admin/home/hot-products')
  }, [router])

  // 重定向中显示加载状态
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">正在跳转到热销产品管理页面...</p>
        </div>
      </div>
    </div>
  )
}
