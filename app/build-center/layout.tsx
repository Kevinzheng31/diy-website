'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'

export default function BuildCenterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const isRecommended = pathname === '/build-center/recommended'
  const isCustom = pathname === '/build-center/custom'

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">装机中心</h1>
          <p className="text-gray-600">根据需求选择最适合你的电脑配置</p>
        </div>

        {/* Tab 切换 */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8">
              <Link
                href="/build-center/recommended"
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  isRecommended
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                推荐整机
                <span className="ml-2 text-xs text-gray-400">(适合新手)</span>
              </Link>
              <Link
                href="/build-center/custom"
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  isCustom
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                自定义装机
                <span className="ml-2 text-xs text-gray-400">(适合懂电脑的人)</span>
              </Link>
            </nav>
          </div>
        </div>

        {/* 内容区域 */}
        {children}
      </div>
    </div>
  )
}

