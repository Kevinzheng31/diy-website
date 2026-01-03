// 安全获取产品分类名称的辅助函数

import { Product } from '@/lib/supabase/products'

/**
 * 安全获取产品分类名称
 * 优先级：categories[0].name > category > '未分类'
 * 
 * @param product 产品对象（可能包含 categories 数组或 category 字段）
 * @returns 分类名称字符串
 */
export function getCategoryName(product: {
  categories?: Array<{ id: string; name: string }> | null
  category?: string | { id?: string; name?: string } | null
}): string {
  // 优先使用 categories 数组
  if (product.categories && Array.isArray(product.categories) && product.categories.length > 0) {
    return product.categories[0].name || '未分类'
  }
  
  // 其次使用 category 字段（可能是字符串或对象）
  if (product.category) {
    if (typeof product.category === 'string') {
      return product.category
    }
    if (typeof product.category === 'object' && product.category.name) {
      return product.category.name
    }
  }
  
  // 默认返回 '未分类'
  return '未分类'
}

