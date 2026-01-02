// 服务端产品加载工具函数
// 用于 Next.js 服务端组件中加载产品

import { transformProduct, NormalizedProduct, SupabaseProduct } from '@/types/product'
import { getProductById, type Product as MockProduct } from '@/data/products'
import { normalizeMockProduct } from '@/types/product'
import { supabaseServer } from '@/lib/supabaseServer'

/**
 * 从数据库加载单个产品（服务端）
 * @param id 产品ID（字符串或数字，支持 UUID）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export async function loadProductFromDatabaseServer(id: string | number): Promise<NormalizedProduct | null> {
  try {
    const { data, error } = await supabaseServer
      .from('products')
      .select(`
        id,
        name,
        brand,
        category_id,
        description,
        price_original,
        price_current,
        stock,
        status,
        image_url,
        specs,
        created_at,
        categories!category_id (
          id,
          name,
          slug
        )
      `)
      .eq('id', id)  // Supabase 会自动处理字符串和数字类型
      .maybeSingle()

    if (error || !data) {
      return null
    }

    return transformProduct(data as SupabaseProduct)
  } catch (error) {
    console.error('Failed to load product from database:', error)
    return null
  }
}

/**
 * 从 mock 数据加载单个产品（服务端）
 * @param id 产品ID（字符串或数字，如果是字符串会尝试转换为数字）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export function loadProductFromMockServer(id: string | number): NormalizedProduct | null {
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
 * 加载单个产品（优先从数据库，如果数据库没有则从 mock 数据）
 * @param id 产品ID（字符串或数字，支持 UUID）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export async function loadProductServer(id: string | number): Promise<NormalizedProduct | null> {
  // 优先从数据库加载（支持 UUID 字符串）
  const dbProduct = await loadProductFromDatabaseServer(id)
  if (dbProduct) {
    return dbProduct
  }

  // 如果数据库没有，尝试从 mock 数据加载
  // 重要：只有可转换为数字的ID才fallback到mock（UUID字符串不应该fallback）
  const numericId = typeof id === 'string' ? parseInt(id, 10) : id
  // 如果ID是字符串且不能转换为有效数字（如UUID），不应该fallback到mock
  if (typeof id === 'string' && isNaN(numericId)) {
    // UUID字符串，数据库中找不到就直接返回null，不fallback到mock
    return null
  }

  // 只有数字ID或可转换为数字的字符串才fallback到mock
  return loadProductFromMockServer(numericId)
}
