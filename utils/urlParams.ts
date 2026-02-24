/**
 * URL 参数工具函数
 * 用于将筛选条件与 URL 参数进行转换
 */

import type { ProductDomain } from '@/types/category'

export interface FilterParams {
  q?: string // 搜索关键词
  min?: string // 最低价格
  max?: string // 最高价格
  domain?: ProductDomain // 产品域筛选
  category?: string[] // 分类（数组）
  brand?: string[] // 品牌（数组）
  badge?: string[] // 标签（数组）
  inStock?: string // 是否现货 (true/false)
  sort?: string // 排序方式
}

/**
 * 从 URLSearchParams 解析筛选参数
 */
export function parseFilterParams(searchParams: URLSearchParams): FilterParams {
  const params: FilterParams = {}

  // 搜索关键词
  if (searchParams.get('q')) {
    params.q = searchParams.get('q') || undefined
  }

  // 价格区间
  if (searchParams.get('min')) {
    params.min = searchParams.get('min') || undefined
  }
  if (searchParams.get('max')) {
    params.max = searchParams.get('max') || undefined
  }

  // 产品域筛选
  const domain = searchParams.get('domain')
  if (domain && ['part', 'build', 'peripheral'].includes(domain)) {
    params.domain = domain as ProductDomain
  }

  // 分类（支持多个）
  const categories = searchParams.getAll('category')
  if (categories.length > 0) {
    params.category = categories
  }

  // 品牌（支持多个）
  const brands = searchParams.getAll('brand')
  if (brands.length > 0) {
    params.brand = brands
  }

  // 标签（支持多个）
  const badges = searchParams.getAll('badge')
  if (badges.length > 0) {
    params.badge = badges
  }

  // 是否现货
  if (searchParams.get('inStock')) {
    params.inStock = searchParams.get('inStock') || undefined
  }

  // 排序
  if (searchParams.get('sort')) {
    params.sort = searchParams.get('sort') || undefined
  }

  return params
}

/**
 * 将筛选参数转换为 URLSearchParams
 */
export function buildFilterParams(params: Partial<FilterParams>): URLSearchParams {
  const searchParams = new URLSearchParams()

  if (params.q) {
    searchParams.set('q', params.q)
  }

  if (params.min) {
    searchParams.set('min', params.min)
  }

  if (params.max) {
    searchParams.set('max', params.max)
  }

  if (params.domain) {
    searchParams.set('domain', params.domain)
  }

  if (params.category && params.category.length > 0) {
    params.category.forEach((cat) => searchParams.append('category', cat))
  }

  if (params.brand && params.brand.length > 0) {
    params.brand.forEach((brand) => searchParams.append('brand', brand))
  }

  if (params.badge && params.badge.length > 0) {
    params.badge.forEach((badge) => searchParams.append('badge', badge))
  }

  if (params.inStock) {
    searchParams.set('inStock', params.inStock)
  }

  if (params.sort) {
    searchParams.set('sort', params.sort)
  }

  return searchParams
}

/**
 * 检查是否有活跃的筛选条件
 */
export function hasActiveFilters(params: FilterParams): boolean {
  return !!(
    params.q ||
    params.min ||
    params.max ||
    params.domain ||
    (params.category && params.category.length > 0) ||
    (params.brand && params.brand.length > 0) ||
    (params.badge && params.badge.length > 0) ||
    params.inStock === 'true' ||
    params.sort
  )
}

