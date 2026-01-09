// 获取分类图片的辅助函数
import type { Category } from '@/types/category'

/**
 * 获取分类图片 URL
 * 如果分类有图片则返回图片 URL，否则返回默认占位图
 * 
 * @param category 分类对象（可能为 null 或 undefined）
 * @returns 图片 URL
 */
export function getCategoryImage(category: Category | null | undefined): string {
  // 默认占位图路径
  const placeholderImage = '/images/category-placeholder.png'
  
  // 如果分类不存在，返回占位图
  if (!category) {
    return placeholderImage
  }
  
  // 如果分类有图片 URL 且不为空，返回图片 URL
  if (category.image_url && category.image_url.trim() !== '') {
    return category.image_url
  }
  
  // 否则返回占位图
  return placeholderImage
}

