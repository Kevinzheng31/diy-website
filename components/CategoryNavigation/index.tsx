'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getCategoryImage } from '@/utils/getCategoryImage'
import type { Category } from '@/types/category'

export default function CategoryNavigation() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // 从 API 加载分类数据
  useEffect(() => {
    async function loadCategories() {
      try {
        setLoading(true)
        const response = await fetch('/api/categories')
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          setCategories(result.data)
        } else {
          console.warn('加载分类失败:', result.error)
          setCategories([])
        }
      } catch (error) {
        console.error('加载分类失败:', error)
        setCategories([])
      } finally {
        setLoading(false)
      }
    }

    loadCategories()
  }, [])

  // 加载中状态：不显示组件，避免首页一直显示"加载中..."
  if (loading) {
    return null
  }

  // 空数据状态：不显示组件
  if (categories.length === 0) {
    return null
  }

  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        {/* 标题 */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">产品分类</h2>
          <p className="text-gray-600">选择您需要的硬件分类</p>
        </div>

        {/* 分类网格 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {categories.map((category) => {
            const imageUrl = getCategoryImage(category)
            const categoryLink = `/categories/${category.slug}`
            
            return (
              <Link
                key={category.id}
                href={categoryLink}
                className="group flex flex-col items-center justify-center p-6 bg-gray-50 rounded-xl hover:bg-blue-50 transition-all duration-300 hover:shadow-lg hover:scale-105 border border-gray-200 hover:border-blue-300"
              >
                {/* 分类图片或图标 */}
                <div className="w-16 h-16 mb-3 group-hover:scale-110 transition-transform duration-300 flex items-center justify-center overflow-hidden rounded-lg">
                  {category.image_url ? (
                    <img
                      src={imageUrl}
                      alt={category.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-5xl">
                      {/* 如果没有图片，可以显示默认图标或文字 */}
                      {category.name.charAt(0)}
                    </div>
                  )}
                </div>
                
                {/* 名称 */}
                <span className="text-lg font-semibold text-gray-800 group-hover:text-blue-600 transition-colors text-center">
                  {category.name}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

