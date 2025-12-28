'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { parseFilterParams, buildFilterParams } from '@/utils/urlParams'
import { formatPriceUSD } from '@/utils/price'

export default function ActiveFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const params = parseFilterParams(searchParams)

  // 检查是否有活跃的筛选
  const hasActiveFilters = !!(
    params.min ||
    params.max ||
    (params.category && params.category.length > 0) ||
    (params.brand && params.brand.length > 0) ||
    (params.badge && params.badge.length > 0) ||
    params.rating ||
    params.inStock === 'true' ||
    params.sort
  )

  if (!hasActiveFilters) return null

  // 移除单个筛选条件
  const removeFilter = (type: string, value?: string) => {
    const newParams = { ...params }

    switch (type) {
      case 'min':
        delete newParams.min
        break
      case 'max':
        delete newParams.max
        break
      case 'category':
        if (value) {
          newParams.category = (newParams.category || []).filter((c) => c !== value)
          if (newParams.category.length === 0) delete newParams.category
        }
        break
      case 'brand':
        if (value) {
          newParams.brand = (newParams.brand || []).filter((b) => b !== value)
          if (newParams.brand.length === 0) delete newParams.brand
        }
        break
      case 'badge':
        if (value) {
          newParams.badge = (newParams.badge || []).filter((b) => b !== value)
          if (newParams.badge.length === 0) delete newParams.badge
        }
        break
      case 'rating':
        delete newParams.rating
        break
      case 'inStock':
        delete newParams.inStock
        break
      case 'sort':
        delete newParams.sort
        break
    }

    const newSearchParams = buildFilterParams(newParams)
    const newUrl = `${pathname}${newSearchParams.toString() ? `?${newSearchParams.toString()}` : ''}`
    router.replace(newUrl, { scroll: false })
  }

  // 清空所有筛选
  const clearAll = () => {
    router.replace(pathname, { scroll: false })
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="text-sm text-gray-600">已应用：</span>

      {/* 价格范围 */}
      {(params.min || params.max) && (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          {params.min && params.max
            ? `价格: ${formatPriceUSD(parseFloat(params.min))} - ${formatPriceUSD(parseFloat(params.max))}`
            : params.min
            ? `价格: ≥${formatPriceUSD(parseFloat(params.min))}`
            : `价格: ≤${formatPriceUSD(parseFloat(params.max || '0'))}`}
          <button
            onClick={() => {
              if (params.min) removeFilter('min')
              if (params.max) removeFilter('max')
            }}
            className="ml-1 hover:text-blue-600"
          >
            ×
          </button>
        </span>
      )}

      {/* 分类 */}
      {params.category?.map((cat) => (
        <span key={cat} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          {cat}
          <button
            onClick={() => removeFilter('category', cat)}
            className="ml-1 hover:text-blue-600"
          >
            ×
          </button>
        </span>
      ))}

      {/* 品牌 */}
      {params.brand?.map((brand) => (
        <span key={brand} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          {brand}
          <button
            onClick={() => removeFilter('brand', brand)}
            className="ml-1 hover:text-blue-600"
          >
            ×
          </button>
        </span>
      ))}

      {/* 标签 */}
      {params.badge?.map((badge) => (
        <span key={badge} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          {badge}
          <button
            onClick={() => removeFilter('badge', badge)}
            className="ml-1 hover:text-blue-600"
          >
            ×
          </button>
        </span>
      ))}

      {/* 评分 */}
      {params.rating && (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          评分 ≥ {params.rating} 星
          <button
            onClick={() => removeFilter('rating')}
            className="ml-1 hover:text-blue-600"
          >
            ×
          </button>
        </span>
      )}

      {/* 现货 */}
      {params.inStock === 'true' && (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          仅现货
          <button
            onClick={() => removeFilter('inStock')}
            className="ml-1 hover:text-blue-600"
          >
            ×
          </button>
        </span>
      )}

      {/* 排序 */}
      {params.sort && (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          {params.sort === 'price-asc' && '价格：从低到高'}
          {params.sort === 'price-desc' && '价格：从高到低'}
          {params.sort === 'rating-desc' && '评分：从高到低'}
          {params.sort === 'newest' && '最新上架'}
          <button
            onClick={() => removeFilter('sort')}
            className="ml-1 hover:text-blue-600"
          >
            ×
          </button>
        </span>
      )}

      {/* 清空全部 */}
      <button
        onClick={clearAll}
        className="px-3 py-1 text-sm text-gray-600 hover:text-gray-900 underline"
      >
        清空全部
      </button>
    </div>
  )
}

