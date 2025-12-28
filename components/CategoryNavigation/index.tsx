'use client'

import Link from 'next/link'

interface Category {
  id: number
  name: string
  icon: string
  link: string
}

const categories: Category[] = [
  {
    id: 1,
    name: 'CPU',
    icon: '💻',
    link: '/categories/cpu'
  },
  {
    id: 2,
    name: '主板',
    icon: '🔌',
    link: '/categories/motherboard'
  },
  {
    id: 3,
    name: '显卡',
    icon: '🎮',
    link: '/categories/gpu'
  },
  {
    id: 4,
    name: '内存',
    icon: '📦',
    link: '/categories/memory'
  },
  {
    id: 5,
    name: '硬盘/SSD',
    icon: '💾',
    link: '/categories/storage'
  },
  {
    id: 6,
    name: '电源',
    icon: '⚡',
    link: '/categories/power'
  },
  {
    id: 7,
    name: '机箱',
    icon: '📦',
    link: '/categories/case'
  },
  {
    id: 8,
    name: '散热器',
    icon: '❄️',
    link: '/categories/cooler'
  },
  {
    id: 9,
    name: '显示器',
    icon: '🖥️',
    link: '/categories/monitor'
  },
  {
    id: 10,
    name: '外设',
    icon: '🖱️',
    link: '/categories/peripherals'
  }
]

export default function CategoryNavigation() {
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
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.link}
              className="group flex flex-col items-center justify-center p-6 bg-gray-50 rounded-xl hover:bg-blue-50 transition-all duration-300 hover:shadow-lg hover:scale-105 border border-gray-200 hover:border-blue-300"
            >
              {/* 图标 */}
              <div className="text-5xl mb-3 group-hover:scale-110 transition-transform duration-300">
                {category.icon}
              </div>
              
              {/* 名称 */}
              <span className="text-lg font-semibold text-gray-800 group-hover:text-blue-600 transition-colors">
                {category.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

