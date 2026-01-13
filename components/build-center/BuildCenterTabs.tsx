'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'

export default function BuildCenterTabs() {
  const pathname = usePathname()
  const isRecommended = pathname === '/build-center/recommended'
  const isCustom = pathname === '/build-center/custom'

  return (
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
  )
}

