'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { parseFilterParams, buildFilterParams, type FilterParams } from '@/utils/urlParams'
import FilterPanel from '@/components/filters/FilterPanel'

interface FilterDrawerProps {
  isOpen: boolean
  onClose: () => void
  availableCategories: string[]
  availableBrands: string[]
  priceRange?: { min: number; max: number }
}

export default function FilterDrawer({
  isOpen,
  onClose,
  availableCategories,
  availableBrands,
  priceRange
}: FilterDrawerProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // 从 URL 解析已应用的筛选条件
  const appliedParams = parseFilterParams(searchParams)

  // 本地临时状态（用户正在编辑的筛选条件）
  const [tempParams, setTempParams] = useState<FilterParams>(appliedParams)

  // 当 Drawer 打开时，从 URL 同步到临时状态
  const prevAppliedParamsRef = useRef<string>('')
  useEffect(() => {
    if (isOpen) {
      // 使用深度比较，避免不必要的更新
      const appliedStr = JSON.stringify(appliedParams)
      if (appliedStr !== prevAppliedParamsRef.current) {
        setTempParams(appliedParams)
        prevAppliedParamsRef.current = appliedStr
      }
    }
  }, [isOpen, appliedParams])

  // 草稿模式下的参数变化回调
  const handleDraftChange = (params: FilterParams) => {
    setTempParams(params)
  }

  // 清空所有临时筛选
  const handleClearAll = () => {
    setTempParams({})
    // 直接更新 URL，清空所有筛选条件
    router.replace(pathname, { scroll: false })
    onClose()
  }

  // 取消（不应用，关闭 Drawer）
  const handleCancel = () => {
    setTempParams(appliedParams) // 恢复为已应用的值
    onClose()
  }

  // 立即应用（更新 URL）
  const handleApply = () => {
    const newSearchParams = buildFilterParams(tempParams)
    const queryString = newSearchParams.toString()
    const newUrl = queryString ? `${pathname}?${queryString}` : pathname
    router.replace(newUrl, { scroll: false })
    // 延迟关闭，确保 URL 更新完成
    setTimeout(() => {
      onClose()
    }, 100)
  }

  // 检查是否有未应用的更改
  const hasChanges = JSON.stringify(tempParams) !== JSON.stringify(appliedParams)
  const hasActiveFilters = !!(
    tempParams.q ||
    tempParams.min ||
    tempParams.max ||
    (tempParams.category && tempParams.category.length > 0) ||
    (tempParams.brand && tempParams.brand.length > 0) ||
    (tempParams.badge && tempParams.badge.length > 0) ||
    tempParams.inStock === 'true' ||
    tempParams.sort
  )

  if (!isOpen) return null

  return (
    <>
      {/* 遮罩层 */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity"
        onClick={handleCancel}
      />

      {/* Desktop: 右侧 Drawer */}
      <div className="hidden lg:block fixed right-0 top-0 bottom-0 w-96 bg-white shadow-xl z-50 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900">高级筛选</h2>
          <button
            onClick={handleCancel}
            className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
          >
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 bg-gray-50 overflow-y-auto">
          <FilterPanel
            availableCategories={availableCategories}
            availableBrands={availableBrands}
            priceRange={priceRange}
            showSearch={true}
            mode="draft"
            initialDraftParams={tempParams}
            onDraftChange={handleDraftChange}
            onClear={handleClearAll}
          />
        </div>

        {/* 底部按钮 */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex gap-3 shadow-lg">
          <button
            onClick={handleClearAll}
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
            disabled={!hasActiveFilters}
          >
            清空筛选
          </button>
          <div className="flex-1" /> {/* 占位符，将右侧按钮推到最右 */}
          <button
            onClick={handleApply}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
            disabled={!hasChanges}
          >
            立即应用 ✓
          </button>
        </div>
      </div>

      {/* Mobile: 底部 Sheet */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-lg shadow-xl z-50 max-h-[85vh] overflow-y-auto flex flex-col">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900">高级筛选</h3>
          <button
            onClick={handleCancel}
            className="p-2 text-gray-500 hover:text-gray-700"
          >
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          <FilterPanel
            availableCategories={availableCategories}
            availableBrands={availableBrands}
            priceRange={priceRange}
            showSearch={true}
            mode="draft"
            initialDraftParams={tempParams}
            onDraftChange={handleDraftChange}
            onClear={handleClearAll}
          />
        </div>

        {/* 底部按钮 */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-3 flex gap-3 shadow-lg">
          <button
            onClick={handleClearAll}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
            disabled={!hasActiveFilters}
          >
            清空筛选
          </button>
          <div className="flex-1" /> {/* 占位符，将右侧按钮推到最右 */}
          <button
            onClick={handleApply}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
            disabled={!hasChanges}
          >
            立即应用 ✓
          </button>
        </div>
      </div>
    </>
  )
}

