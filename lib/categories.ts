/**
 * 分类数据获取函数
 * 用于客户端从 API 获取分类列表
 */

import type { Category } from '@/types/category'

/**
 * 从 API 获取所有分类
 * 按 created_at ASC 排序
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const response = await fetch('/api/categories', {
      cache: 'no-store',
    })
    
    if (!response.ok) {
      console.error('[getCategories] API 响应错误:', response.status)
      return []
    }
    
    const result = await response.json()
    
    if (result.error) {
      console.error('[getCategories] API 返回错误:', result.error)
      return []
    }
    
    if (!result.data || !Array.isArray(result.data)) {
      return []
    }
    
    // 按 created_at ASC 排序
    return result.data.sort((a: Category, b: Category) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
      return dateA - dateB
    })
  } catch (error) {
    console.error('[getCategories] 获取分类失败:', error)
    return []
  }
}
