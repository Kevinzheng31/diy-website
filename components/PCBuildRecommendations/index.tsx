'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

// 推荐装机数据类型（从 API 返回）
interface RecommendBuild {
  id: string
  title: string
  description: string | null
  cover_image: string | null
  order_index: number
}

export default function PCBuildRecommendations() {
  const [builds, setBuilds] = useState<RecommendBuild[]>([])
  const [loading, setLoading] = useState(true)

  // 从 API 加载装机推荐数据
  useEffect(() => {
    async function loadBuilds() {
      try {
        setLoading(true)
        // 使用 no-store 避免缓存，确保获取最新数据
        const response = await fetch('/api/home/recommend-builds', { cache: 'no-store' })
        const result = await response.json()

        if (response.ok && result.data && Array.isArray(result.data)) {
          setBuilds(result.data)
        } else {
          console.error('加载装机推荐失败:', result.error)
          setBuilds([])
        }
      } catch (error) {
        console.error('加载装机推荐失败:', error)
        setBuilds([])
      } finally {
        setLoading(false)
      }
    }

    loadBuilds()
  }, [])

  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        {/* 标题 */}
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">装机配置推荐</h2>
          <p className="text-gray-600">专业团队为您推荐不同价位的装机方案</p>
        </div>

        {/* 配置卡片网格 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            <div className="col-span-4 text-center py-8 text-gray-500">加载中...</div>
          ) : builds.length === 0 ? (
            <div className="col-span-4 text-center py-8 text-gray-500">暂无装机配置推荐</div>
          ) : (
            builds.map((build) => (
              <Link
                key={build.id}
                href={`/recommend-builds/${build.id}`}
                className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 border border-gray-200 overflow-hidden block"
              >
                {/* 封面图片 */}
                <div className="relative h-48 bg-gray-100 overflow-hidden group">
                  {build.cover_image ? (
                    <img
                      src={build.cover_image}
                      alt={build.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      onError={(e) => {
                        // 图片加载失败时显示占位图
                        const target = e.target as HTMLImageElement
                        target.style.display = 'none'
                        const placeholder = target.parentElement?.querySelector('.placeholder')
                        if (placeholder) {
                          (placeholder as HTMLElement).style.display = 'flex'
                        }
                      }}
                    />
                  ) : null}
                  {/* 占位图（当没有图片或图片加载失败时显示） */}
                  <div 
                    className={`absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center ${build.cover_image ? 'hidden' : ''} placeholder`}
                  >
                    <svg className="w-16 h-16 text-white opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="64" height="64">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>

                {/* 内容区域 */}
                <div className="p-6">
                  {/* 标题 */}
                  <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                    {build.title}
                  </h3>

                  {/* 描述 */}
                  {build.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                      {build.description}
                    </p>
                  )}

                  {/* 查看按钮 */}
                  <div className="text-center">
                    <span className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold text-sm">
                      查看详情
                    </span>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        {/* 底部提示 */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 text-sm">
            配置价格仅供参考，实际价格可能因市场波动而变化
          </p>
          <Link
            href="/build-center/recommended"
            className="inline-block mt-4 text-blue-600 hover:text-blue-700 font-semibold"
          >
            查看更多配置方案 →
          </Link>
        </div>
      </div>
    </section>
  )
}

