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
      .select('*')
      .eq('id', id)  // Supabase 会自动处理字符串和数字类型
      .single()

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

  // 如果数据库没有，从 mock 数据加载（开发用途）
  // 注意：只有数字 ID 或可转换为数字的字符串才会从 mock 加载
  return loadProductFromMockServer(id)
}
