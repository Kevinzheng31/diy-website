// 产品加载工具函数
// 统一处理从数据库和 mock 数据加载产品

import { transformProduct, NormalizedProduct, SupabaseProduct } from '@/types/product'
import { getProductById, getAllProducts, type Product as MockProduct } from '@/data/products'
import { normalizeMockProduct } from '@/types/product'

/**
 * 从数据库加载单个产品
 * @param id 产品ID（字符串或数字）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export async function loadProductFromDatabase(id: string | number): Promise<NormalizedProduct | null> {
  try {
    const response = await fetch('/api/products')
    const result = await response.json()

    if (result.error || !result.data) {
      return null
    }

    const products = result.data as SupabaseProduct[]
    // 使用字符串比较，因为 ID 可能是字符串或数字
    const product = products.find(p => String(p.id) === String(id))

    if (!product) {
      return null
    }

    return transformProduct(product)
  } catch (error) {
    console.error('Failed to load product from database:', error)
    return null
  }
}

/**
 * 从数据库加载所有产品
 * @returns 规范化后的产品数组
 */
export async function loadAllProductsFromDatabase(): Promise<NormalizedProduct[]> {
  try {
    const response = await fetch('/api/products')
    const result = await response.json()

    if (result.error || !result.data) {
      return []
    }

    const products = result.data as SupabaseProduct[]
    return products.map(transformProduct)
  } catch (error) {
    console.error('Failed to load products from database:', error)
    return []
  }
}

/**
 * 从 mock 数据加载单个产品
 * @param id 产品ID（字符串或数字，如果是字符串会尝试转换为数字）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export function loadProductFromMock(id: string | number): NormalizedProduct | null {
  // Mock 数据使用数字 ID，如果是字符串尝试转换
  const numericId = typeof id === 'string' ? parseInt(id, 10) : id
  if (isNaN(numericId as number)) {
    return null
  }
  
  const mockProduct = getProductById(numericId as number)
  if (!mockProduct) {
    return null
  }
  return normalizeMockProduct(mockProduct)
}

/**
 * 从 mock 数据加载所有产品
 * @returns 规范化后的产品数组
 */
export function loadAllProductsFromMock(): NormalizedProduct[] {
  const mockProducts = getAllProducts()
  return mockProducts.map(normalizeMockProduct)
}

/**
 * 加载单个产品（优先从数据库，如果数据库没有则从 mock 数据）
 * @param id 产品ID（字符串或数字）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export async function loadProduct(id: string | number): Promise<NormalizedProduct | null> {
  // 优先从数据库加载
  const dbProduct = await loadProductFromDatabase(id)
  if (dbProduct) {
    return dbProduct
  }

  // 如果数据库没有，从 mock 数据加载（开发用途）
  // 注意：mock 数据只支持数字 ID，所以只有数字 ID 或可转换为数字的字符串才会 fallback
  return loadProductFromMock(id)
}

/**
 * 批量加载产品（优先从数据库，补充 mock 数据）
 * 用于购物车、收藏等需要批量加载产品的场景
 * @param ids 产品ID数组（支持字符串和数字）
 * @returns 规范化后的产品数组
 */
export async function loadProducts(ids: (string | number)[]): Promise<NormalizedProduct[]> {
  if (ids.length === 0) {
    return []
  }

  // 先从数据库加载所有产品
  const allDbProducts = await loadAllProductsFromDatabase()
  // 使用字符串键进行比较，因为 ID 可能是字符串或数字
  const dbProductMap = new Map<string, NormalizedProduct>()
  allDbProducts.forEach(p => {
    dbProductMap.set(String(p.id), p)
  })

  // 从数据库产品中筛选出需要的产品
  const result: NormalizedProduct[] = []
  const missingIds: (string | number)[] = []

  for (const id of ids) {
    const idKey = String(id)
    const dbProduct = dbProductMap.get(idKey)
    if (dbProduct) {
      result.push(dbProduct)
    } else {
      missingIds.push(id)
    }
  }

  // 对于数据库中没有的产品，从 mock 数据加载（开发用途）
  // 注意：只有数字 ID 或可转换为数字的字符串才会从 mock 加载
  for (const id of missingIds) {
    const mockProduct = loadProductFromMock(id)
    if (mockProduct) {
      result.push(mockProduct)
    }
  }

  return result
}
