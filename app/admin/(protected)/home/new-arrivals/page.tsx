'use client'

import Link from 'next/link'

export default function NewArrivalsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 头部 */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">新品上市管理</h1>
            <p className="text-gray-600 mt-1">管理首页新品上市模块</p>
          </div>
          <Link
            href="/admin"
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            返回
          </Link>
        </div>

        {/* 占位内容 */}
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
          <div className="p-6 border rounded-lg bg-gray-50 text-center">
            <p className="text-gray-600 text-lg">模块开发中，占位页面</p>
          </div>
        </div>
      </div>
    </div>
  )
}

