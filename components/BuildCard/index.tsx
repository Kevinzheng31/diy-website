'use client'

import Link from 'next/link'
import { formatPriceUSD } from '@/utils/price'

interface Component {
  cpu: string
  gpu: string
  memory: string
  storage: string
  motherboard: string
  power: string
  case: string
}

interface BuildCardProps {
  id: string
  name: string
  priceRange: string
  totalPrice: number
  scenario: string
  description: string
  components: Component
  link: string
  image: string
}

export default function BuildCard({
  id,
  name,
  priceRange,
  totalPrice,
  scenario,
  description,
  components,
  link,
  image
}: BuildCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 border border-gray-200 overflow-hidden">
      {/* 头部 */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
        <h3 className="text-xl font-bold mb-1">{name}</h3>
        <p className="text-sm opacity-90">{priceRange}</p>
      </div>

      {/* 图片区域 */}
      <div className="relative h-48 bg-gray-100 overflow-hidden group">
        <div 
          className="w-full h-full bg-cover bg-center group-hover:scale-110 transition-transform duration-300"
          style={{ backgroundImage: `url(${image})` }}
        />
      </div>

      {/* 内容区域 */}
      <div className="p-6">
        {/* 总价 */}
        <div className="mb-4">
          <div className="text-3xl font-bold text-red-600 mb-1">
            {formatPriceUSD(totalPrice)}
          </div>
          <p className="text-sm text-gray-600">预估总价</p>
        </div>

        {/* 适用场景 */}
        <div className="mb-4">
          <div className="flex items-center mb-2">
            <svg className="w-5 h-5 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-semibold text-gray-900">适用场景</span>
          </div>
          <p className="text-gray-700 text-sm ml-7">{scenario}</p>
        </div>

        {/* 主要配件 */}
        <div className="mb-4">
          <h4 className="font-semibold text-gray-900 mb-3">主要配件</h4>
          <div className="space-y-2 text-sm">
            <div className="flex items-start">
              <span className="text-gray-500 w-16 flex-shrink-0">CPU：</span>
              <span className="text-gray-900">{components.cpu}</span>
            </div>
            <div className="flex items-start">
              <span className="text-gray-500 w-16 flex-shrink-0">显卡：</span>
              <span className="text-gray-900">{components.gpu}</span>
            </div>
            <div className="flex items-start">
              <span className="text-gray-500 w-16 flex-shrink-0">内存：</span>
              <span className="text-gray-900">{components.memory}</span>
            </div>
            <div className="flex items-start">
              <span className="text-gray-500 w-16 flex-shrink-0">硬盘：</span>
              <span className="text-gray-900">{components.storage}</span>
            </div>
            <div className="flex items-start">
              <span className="text-gray-500 w-16 flex-shrink-0">主板：</span>
              <span className="text-gray-900">{components.motherboard}</span>
            </div>
            <div className="flex items-start">
              <span className="text-gray-500 w-16 flex-shrink-0">电源：</span>
              <span className="text-gray-900">{components.power}</span>
            </div>
            <div className="flex items-start">
              <span className="text-gray-500 w-16 flex-shrink-0">机箱：</span>
              <span className="text-gray-900">{components.case}</span>
            </div>
          </div>
        </div>

        {/* 描述 */}
        <p className="text-sm text-gray-600 mb-4">{description}</p>

        {/* 按钮 */}
        <Link
          href={link}
          className="block w-full text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
        >
          查看详细配置
        </Link>
      </div>
    </div>
  )
}

