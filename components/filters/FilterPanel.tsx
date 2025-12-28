'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { parseFilterParams, buildFilterParams, type FilterParams } from '@/utils/urlParams'
import { formatPriceUSD } from '@/utils/price'

interface FilterPanelProps {
  availableCategories: string[]
  availableBrands: string[]
  priceRange?: { min: number; max: number }
  showSearch?: boolean
  mode?: 'realtime' | 'draft' // 实时模式 or 草稿模式
  // 草稿模式下的回调
  onDraftChange?: (params: FilterParams) => void
  onClear?: () => void
  // 草稿模式下的外部初始值（用于 Drawer 打开时同步）
  initialDraftParams?: FilterParams
}

const BADGE_OPTIONS = [
  { value: '新品', label: '新品' },
  { value: '热销', label: '热销' },
  { value: '特价', label: '特价' }
]

const SORT_OPTIONS = [
  { value: '', label: '默认排序' },
  { value: 'price-asc', label: '价格：从低到高' },
  { value: 'price-desc', label: '价格：从高到低' },
  { value: 'rating-desc', label: '评分：从高到低' },
  { value: 'newest', label: '最新上架' }
]

export default function FilterPanel({
  availableCategories,
  availableBrands,
  priceRange,
  showSearch = true,
  mode = 'realtime',
  onDraftChange,
  onClear,
  initialDraftParams
}: FilterPanelProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // 从 URL 解析已应用的筛选条件（作为基础值）
  const baseParams = parseFilterParams(searchParams)

  // 实时模式：直接使用 URL 参数
  // 草稿模式：使用临时状态
  // 如果提供了 initialDraftParams，则使用它作为初始值
  const [draftParams, setDraftParams] = useState<FilterParams>(
    initialDraftParams || baseParams
  )
  const [localMinPrice, setLocalMinPrice] = useState(
    initialDraftParams?.min || baseParams.min || ''
  )
  const [localMaxPrice, setLocalMaxPrice] = useState(
    initialDraftParams?.max || baseParams.max || ''
  )

  // 当前使用的参数（根据模式选择）
  const currentParams = mode === 'realtime' ? baseParams : draftParams

  // 价格范围（用于滑块）
  const minPriceValue = priceRange?.min ?? 0
  const maxPriceValue = priceRange?.max ?? 10000
  const currentMin = currentParams.min ? Math.max(parseFloat(currentParams.min), minPriceValue) : minPriceValue
  const currentMax = currentParams.max ? Math.min(parseFloat(currentParams.max), maxPriceValue) : maxPriceValue

  // 当切换到草稿模式时，从 URL 同步到临时状态
  useEffect(() => {
    if (mode === 'draft') {
      const initialParams = initialDraftParams !== undefined ? initialDraftParams : baseParams
      setDraftParams(initialParams)
      setLocalMinPrice(initialParams.min || '')
      setLocalMaxPrice(initialParams.max || '')
      // 通知父组件初始状态
      if (onDraftChange) {
        onDraftChange(initialParams)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]) // 只在模式变化时同步，baseParams 和 initialDraftParams 变化由其他 useEffect 处理

  // 在 draft 模式下，当 initialDraftParams 变化时（Drawer 打开时），同步到临时状态
  // 这确保当 Drawer 打开时，显示的是当前 URL 的状态
  const prevInitialDraftParamsRef = useRef<string>('')
  useEffect(() => {
    if (mode === 'draft' && initialDraftParams !== undefined) {
      // 使用深度比较，避免不必要的更新
      const currentStr = JSON.stringify(initialDraftParams)
      if (currentStr !== prevInitialDraftParamsRef.current) {
        setDraftParams(initialDraftParams)
        setLocalMinPrice(initialDraftParams.min || '')
        setLocalMaxPrice(initialDraftParams.max || '')
        prevInitialDraftParamsRef.current = currentStr
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDraftParams, mode]) // onDraftChange 是稳定的回调函数，不需要加入依赖

  // 实时模式：更新 URL
  const updateRealtimeParams = (updates: Partial<FilterParams>) => {
    const newParams = { ...baseParams, ...updates }
    
    // 清理空值
    Object.keys(newParams).forEach((key) => {
      const value = newParams[key as keyof FilterParams]
      if (Array.isArray(value) && value.length === 0) {
        delete newParams[key as keyof FilterParams]
      } else if (value === '' || value === undefined) {
        delete newParams[key as keyof FilterParams]
      }
    })

    const newSearchParams = buildFilterParams(newParams)
    const newUrl = `${pathname}${newSearchParams.toString() ? `?${newSearchParams.toString()}` : ''}`
    router.replace(newUrl, { scroll: false })
  }

  // 草稿模式：更新临时状态并通知父组件
  const updateDraftParams = (updates: Partial<FilterParams>) => {
    // 使用函数式更新，确保获取最新的 draftParams
    setDraftParams((prevParams) => {
      const newParams = { ...prevParams, ...updates }
      
      // 清理空值
      Object.keys(newParams).forEach((key) => {
        const value = newParams[key as keyof FilterParams]
        if (Array.isArray(value) && value.length === 0) {
          delete newParams[key as keyof FilterParams]
        } else if (value === '' || value === undefined) {
          delete newParams[key as keyof FilterParams]
        }
      })

      // 通知父组件
      if (onDraftChange) {
        onDraftChange(newParams)
      }

      return newParams
    })
  }

  // 统一的更新函数
  const updateParams = mode === 'realtime' ? updateRealtimeParams : updateDraftParams

  // 处理搜索关键词
  const handleQueryChange = (value: string) => {
    updateParams({ q: value || undefined })
  }

  // 处理价格变化
  const handleMinPriceChange = (value: string) => {
    setLocalMinPrice(value)
    if (!value || value === '') {
      updateParams({ min: undefined })
    } else {
      updateParams({ min: value })
    }
  }

  const handleMaxPriceChange = (value: string) => {
    setLocalMaxPrice(value)
    if (!value || value === '') {
      updateParams({ max: undefined })
    } else {
      updateParams({ max: value })
    }
  }

  // 处理滑块变化
  const handleSliderChange = (type: 'min' | 'max', value: number) => {
    const numValue = parseFloat(value.toString())
    if (type === 'min') {
      const minValue = Math.min(Math.max(numValue, minPriceValue), currentMax - 1)
      setLocalMinPrice(minValue.toString())
      updateParams({ min: minValue >= minPriceValue ? minValue.toString() : undefined })
    } else {
      const maxValue = Math.max(Math.min(numValue, maxPriceValue), currentMin + 1)
      setLocalMaxPrice(maxValue.toString())
      updateParams({ max: maxValue <= maxPriceValue ? maxValue.toString() : undefined })
    }
  }

  // 处理分类切换
  const handleCategoryToggle = (category: string) => {
    const current = currentParams.category || []
    const updated = current.includes(category)
      ? current.filter((c) => c !== category)
      : [...current, category]
    updateParams({ category: updated.length > 0 ? updated : undefined })
  }

  // 处理品牌切换
  const handleBrandToggle = (brand: string) => {
    const current = currentParams.brand || []
    const updated = current.includes(brand)
      ? current.filter((b) => b !== brand)
      : [...current, brand]
    updateParams({ brand: updated.length > 0 ? updated : undefined })
  }

  // 处理标签切换
  const handleBadgeToggle = (badge: string) => {
    const current = currentParams.badge || []
    const updated = current.includes(badge)
      ? current.filter((b) => b !== badge)
      : [...current, badge]
    updateParams({ badge: updated.length > 0 ? updated : undefined })
  }

  // 处理评分变化
  const handleRatingChange = (value: string) => {
    updateParams({ rating: value || undefined })
  }

  // 处理现货切换
  const handleInStockToggle = (checked: boolean) => {
    updateParams({ inStock: checked ? 'true' : undefined })
  }

  // 处理排序变化
  const handleSortChange = (value: string) => {
    updateParams({ sort: value || undefined })
  }

  // 清空所有筛选
  const handleClearFilters = () => {
    setLocalMinPrice('')
    setLocalMaxPrice('')
    if (mode === 'realtime') {
      router.replace(pathname, { scroll: false })
    } else {
      setDraftParams({})
      if (onDraftChange) {
        onDraftChange({})
      }
      if (onClear) {
        onClear()
      }
    }
  }

  // 同步 URL 参数到本地状态（实时模式）
  useEffect(() => {
    if (mode === 'realtime') {
      setLocalMinPrice(baseParams.min || '')
      setLocalMaxPrice(baseParams.max || '')
    }
  }, [mode, baseParams.min, baseParams.max])

  const hasActiveFilters = !!(
    currentParams.q ||
    currentParams.min ||
    currentParams.max ||
    (currentParams.category && currentParams.category.length > 0) ||
    (currentParams.brand && currentParams.brand.length > 0) ||
    (currentParams.badge && currentParams.badge.length > 0) ||
    currentParams.rating ||
    currentParams.inStock === 'true' ||
    currentParams.sort
  )

  return (
    <div className="space-y-4">
      {/* 搜索框 */}
      {showSearch && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">搜索</label>
          <input
            type="text"
            value={currentParams.q || ''}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="搜索产品..."
            className="w-full px-4 py-2 bg-white text-gray-900 placeholder-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 caret-gray-900"
          />
        </div>
      )}

      {/* 价格区间 */}
      {priceRange && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            价格区间
            {(currentParams.min || currentParams.max) && (
              <span className="ml-2 text-xs text-gray-500">
                {formatPriceUSD(currentMin)} - {formatPriceUSD(currentMax)}
              </span>
            )}
          </label>
          <div className="mb-3">
            <input
              type="range"
              min={minPriceValue}
              max={maxPriceValue}
              value={currentMin}
              onChange={(e) => handleSliderChange('min', parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <input
              type="range"
              min={minPriceValue}
              max={maxPriceValue}
              value={currentMax}
              onChange={(e) => handleSliderChange('max', parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 mt-2"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={localMinPrice}
              onChange={(e) => handleMinPriceChange(e.target.value)}
              placeholder="最低"
              min={minPriceValue}
              max={maxPriceValue}
              className="w-full px-3 py-2 bg-white text-gray-900 placeholder-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm caret-gray-900"
            />
            <span className="text-gray-500">-</span>
            <input
              type="number"
              value={localMaxPrice}
              onChange={(e) => handleMaxPriceChange(e.target.value)}
              placeholder="最高"
              min={minPriceValue}
              max={maxPriceValue}
              className="w-full px-3 py-2 bg-white text-gray-900 placeholder-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm caret-gray-900"
            />
          </div>
        </div>
      )}

      {/* 分类 */}
      {availableCategories.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">分类</label>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {availableCategories.map((category) => (
              <label key={category} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                <input
                  type="checkbox"
                  checked={(currentParams.category || []).includes(category)}
                  onChange={() => handleCategoryToggle(category)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">{category}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 品牌 */}
      {availableBrands.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">品牌</label>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {availableBrands.map((brand) => (
              <label key={brand} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                <input
                  type="checkbox"
                  checked={(currentParams.brand || []).includes(brand)}
                  onChange={() => handleBrandToggle(brand)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">{brand}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 标签 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">标签</label>
        <div className="space-y-2">
          {BADGE_OPTIONS.map((badge) => (
            <label key={badge.value} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
              <input
                type="checkbox"
                checked={(currentParams.badge || []).includes(badge.value)}
                onChange={() => handleBadgeToggle(badge.value)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{badge.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 评分 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">最低评分</label>
        <select
          value={currentParams.rating || ''}
          onChange={(e) => handleRatingChange(e.target.value)}
          className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">不限</option>
          <option value="4">4 星及以上</option>
          <option value="4.5">4.5 星及以上</option>
          <option value="5">5 星</option>
        </select>
      </div>

      {/* 是否现货 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
          <input
            type="checkbox"
            checked={currentParams.inStock === 'true'}
            onChange={(e) => handleInStockToggle(e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm font-medium text-gray-700">仅显示现货</span>
        </label>
      </div>

      {/* 排序 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">排序</label>
        <select
          value={currentParams.sort || ''}
          onChange={(e) => handleSortChange(e.target.value)}
          className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* 清空筛选 */}
      {hasActiveFilters && (
        <button
          onClick={handleClearFilters}
          className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm font-semibold"
        >
          清空筛选
        </button>
      )}
    </div>
  )
}

