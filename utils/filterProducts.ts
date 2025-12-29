import type { NormalizedProduct } from '@/types/product'

export interface FilterOptions {
  query?: string
  minPrice?: string | number
  maxPrice?: string | number
  categories?: string[]
  brands?: string[]
  badges?: string[] // 标签：新品、热销、特价
  minRating?: string | number // 最低评分
  inStock?: boolean // 是否现货
  sort?: 'price-asc' | 'price-desc' | 'rating-desc' | 'newest' | ''
}

export function filterProducts(products: NormalizedProduct[], options: FilterOptions): NormalizedProduct[] {
  let result = [...products]

  const { query, minPrice, maxPrice, categories, brands, badges, minRating, inStock, sort } = options

  // 搜索（标题/描述/分类）
  if (query && query.trim()) {
    const q = query.toLowerCase().trim()
    result = result.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q)
    )
  }

  // 价格区间（使用 currentPrice）
  if (minPrice !== undefined && minPrice !== '') {
    const min = typeof minPrice === 'string' ? parseFloat(minPrice) : minPrice
    if (!isNaN(min)) {
      result = result.filter((p) => p.currentPrice >= min)
    }
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    const max = typeof maxPrice === 'string' ? parseFloat(maxPrice) : maxPrice
    if (!isNaN(max)) {
      result = result.filter((p) => p.currentPrice <= max)
    }
  }

  // 分类
  if (categories && categories.length > 0) {
    result = result.filter((p) => categories.includes(p.category))
  }

  // 品牌
  if (brands && brands.length > 0) {
    result = result.filter((p) => brands.includes(p.brand))
  }

  // 标签（badge）
  if (badges && badges.length > 0) {
    result = result.filter((p) => p.badge && badges.includes(p.badge))
  }

  // 最低评分
  if (minRating !== undefined && minRating !== '') {
    const rating = typeof minRating === 'string' ? parseFloat(minRating) : minRating
    if (!isNaN(rating)) {
      result = result.filter((p) => p.rating >= rating)
    }
  }

  // 是否现货
  if (inStock !== undefined && inStock) {
    result = result.filter((p) => p.stock > 0)
  }

  // 排序
  if (sort === 'price-asc') {
    result.sort((a, b) => a.currentPrice - b.currentPrice)
  } else if (sort === 'price-desc') {
    result.sort((a, b) => b.currentPrice - a.currentPrice)
  } else if (sort === 'rating-desc') {
    result.sort((a, b) => {
      // 先按评分排序，评分相同按评价数排序
      if (b.rating !== a.rating) {
        return b.rating - a.rating
      }
      return b.reviews - a.reviews
    })
  } else if (sort === 'newest') {
    // 按ID降序（假设ID越大越新）
    // 如果是字符串ID（UUID），转换为数字比较；如果是数字ID，直接比较
    result.sort((a, b) => {
      const aId = typeof a.id === 'string' ? parseInt(a.id, 10) : a.id
      const bId = typeof b.id === 'string' ? parseInt(b.id, 10) : b.id
      // 如果无法转换为数字，字符串ID排在后面
      if (isNaN(aId as number)) return 1
      if (isNaN(bId as number)) return -1
      return (bId as number) - (aId as number)
    })
  }

  return result
}

// 从产品列表中提取所有唯一的品牌
export function extractBrands(products: NormalizedProduct[]): string[] {
  const brands = Array.from(new Set(products.map((p) => p.brand))).filter(Boolean) as string[]
  return brands.sort()
}

// 从产品列表中提取所有唯一的分类
export function extractCategories(products: NormalizedProduct[]): string[] {
  const categories = Array.from(new Set(products.map((p) => p.category))).filter(Boolean) as string[]
  return categories.sort()
}

