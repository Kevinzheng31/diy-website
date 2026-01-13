'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { parseFilterParams } from '@/utils/urlParams'
import FilterPanel from '@/components/filters/FilterPanel'

interface ProductFiltersProps {
  availableCategories: string[]
  availableBrands: string[]
  priceRange?: { min: number; max: number }
  showSearch?: boolean
}

export default function ProductFilters({
  availableCategories,
  availableBrands,
  priceRange,
  showSearch = true
}: ProductFiltersProps) {
  const searchParams = useSearchParams()
  const params = parseFilterParams(searchParams)
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false)

  const hasActiveFilters = !!(
    params.q ||
    params.min ||
    params.max ||
    (params.category && params.category.length > 0) ||
    (params.brand && params.brand.length > 0) ||
    (params.badge && params.badge.length > 0) ||
    params.rating ||
    params.inStock === 'true' ||
    params.sort
  )

  return (
    <>
      {/* 移动端筛选按钮 */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
          className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg flex items-center justify-between hover:bg-gray-50 shadow-sm"
        >
          <span className="font-medium text-gray-700">筛选条件</span>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
                已筛选
              </span>
            )}
            <svg
              className={`w-5 h-5 text-gray-600 transition-transform ${isMobileFiltersOpen ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>
      </div>

      {/* 桌面端筛选栏 - 固定左侧 */}
      <div className="hidden lg:block">
        <div className="bg-white border border-gray-200 rounded-lg p-6 sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">筛选条件</h2>
            {hasActiveFilters && (
              <span className="bg-blue-100 text-blue-700 text-xs font-semibold rounded-full px-2 py-1">
                已筛选
              </span>
            )}
          </div>
          <FilterPanel
            availableCategories={availableCategories}
            availableBrands={availableBrands}
            priceRange={priceRange}
            showSearch={showSearch}
            mode="realtime"
          />
        </div>
      </div>

      {/* 移动端筛选栏（展开/收起） */}
      {isMobileFiltersOpen && (
        <>
          {/* 遮罩层 */}
          <div
            className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => setIsMobileFiltersOpen(false)}
          />
          {/* 筛选面板 */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-lg shadow-xl z-50 max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">筛选条件</h3>
              <button
                onClick={() => setIsMobileFiltersOpen(false)}
                className="p-2 text-gray-500 hover:text-gray-700"
              >
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 bg-gray-50">
              <FilterPanel
                availableCategories={availableCategories}
                availableBrands={availableBrands}
                priceRange={priceRange}
                showSearch={showSearch}
                mode="realtime"
              />
            </div>
          </div>
        </>
      )}
    </>
  )
}
