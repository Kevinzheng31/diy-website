'use client'

import Link from 'next/link'
import { getAllBuilds } from '@/data/recommendedBuilds'
import { formatPriceUSD } from '@/utils/price'

export default function BuildsPage() {
  const builds = getAllBuilds()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">整机配置方案</h1>
          <p className="text-gray-600">专业团队为您推荐不同价位的装机方案</p>
        </div>

        {/* 配置列表 */}
        {builds.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <p className="text-gray-600 text-lg">暂无配置方案</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {builds.map((build) => (
              <div
                key={build.id}
                className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 border border-gray-200 overflow-hidden"
              >
                {/* 头部 */}
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
                  <h3 className="text-xl font-bold mb-1">{build.name}</h3>
                  <p className="text-sm opacity-90">{build.priceRange}</p>
                </div>

                {/* 图片区域 */}
                <div className="relative h-48 bg-gray-100 overflow-hidden">
                  <div
                    className="w-full h-full bg-cover bg-center"
                    style={{ backgroundImage: `url(${build.image})` }}
                  />
                </div>

                {/* 内容区域 */}
                <div className="p-6">
                  {/* 总价 */}
                  <div className="mb-4">
                    <div className="text-3xl font-bold text-red-600 mb-1">
                      {formatPriceUSD(build.totalPrice)}
                    </div>
                    <p className="text-sm text-gray-600">预估总价</p>
                  </div>

                  {/* 适用场景 */}
                  <div className="mb-4">
                    <div className="flex items-center mb-2">
                      <svg
                        className="w-5 h-5 text-blue-600 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span className="font-semibold text-gray-900">适用场景</span>
                    </div>
                    <p className="text-gray-700 text-sm ml-7">{build.scenario}</p>
                  </div>

                  {/* 主要配件预览 */}
                  <div className="mb-4">
                    <h4 className="font-semibold text-gray-900 mb-2">主要配件</h4>
                    <div className="space-y-1 text-sm">
                      <div className="flex items-start">
                        <span className="text-gray-500 w-16 flex-shrink-0">CPU：</span>
                        <span className="text-gray-900">{build.components.cpu}</span>
                      </div>
                      <div className="flex items-start">
                        <span className="text-gray-500 w-16 flex-shrink-0">显卡：</span>
                        <span className="text-gray-900">{build.components.gpu}</span>
                      </div>
                      <div className="flex items-start">
                        <span className="text-gray-500 w-16 flex-shrink-0">内存：</span>
                        <span className="text-gray-900">{build.components.memory}</span>
                      </div>
                    </div>
                  </div>

                  {/* 描述 */}
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{build.description}</p>

                  {/* 按钮 */}
                  <Link
                    href={`/builds/${build.id}`}
                    className="block w-full text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                  >
                    查看详细配置
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 底部提示 */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 text-sm">
            配置价格仅供参考，实际价格可能因市场波动而变化
          </p>
        </div>
      </div>
    </div>
  )
}

