'use client'

import Link from 'next/link'
import BuildCard from '@/components/BuildCard'
import { getAllBuilds } from '@/data/recommendedBuilds'

export default function PCBuildRecommendations() {
  const builds = getAllBuilds()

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
          {builds.map((build) => (
            <BuildCard
              key={build.id}
              id={build.id}
              name={build.name}
              priceRange={build.priceRange}
              totalPrice={build.totalPrice}
              scenario={build.scenario}
              description={build.description}
              components={build.components}
              link={`/builds/${build.id}`}
              image={build.image}
            />
          ))}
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

