'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getCategoryImage } from '@/utils/getCategoryImage'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import type { Category } from '@/types/category'

export default function CategoryNavigation() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // 从 API 加载分类数据
  useEffect(() => {
    async function loadCategories() {
      try {
        setLoading(true)
        const response = await fetch('/api/categories', { cache: 'no-store' })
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

  // 加载中状态：显示骨架屏
  if (loading) {
    return (
      <section className="py-12 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Card>
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl">产品分类</CardTitle>
              <CardDescription>选择您需要的硬件分类</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                  <div key={i} className="rounded-xl border bg-card p-6 animate-pulse">
                    <div className="w-14 h-14 mx-auto bg-muted rounded-lg mb-3" />
                    <div className="h-4 bg-muted rounded w-2/3 mx-auto" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    )
  }

  // 空数据状态：不显示组件
  if (categories.length === 0) {
    return null
  }

  return (
    <section className="py-12 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl">产品分类</CardTitle>
            <CardDescription>选择您需要的硬件分类</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
              {categories.map((category) => {
                const imageUrl = getCategoryImage(category)
                const categoryLink = `/categories/${category.slug}`
                
                return (
                  <Link
                    key={category.id}
                    href={categoryLink}
                    className="group flex flex-col items-center justify-center p-6 rounded-xl border bg-card hover:bg-accent hover:border-primary/50 transition-all duration-300 hover:shadow-md"
                  >
                    {/* 分类图片或图标 */}
                    <div className="w-14 h-14 mb-3 rounded-lg overflow-hidden flex items-center justify-center bg-muted group-hover:scale-110 transition-transform duration-300">
                      {category.image_url ? (
                        <img
                          src={imageUrl}
                          alt={category.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-3xl font-bold text-muted-foreground">
                          {category.name.charAt(0)}
                        </span>
                      )}
                    </div>
                    
                    {/* 名称 */}
                    <span className="text-sm font-medium text-center group-hover:text-primary transition-colors">
                      {category.name}
                    </span>
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
