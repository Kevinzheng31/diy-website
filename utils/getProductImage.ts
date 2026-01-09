// 获取商品图片的辅助函数
import type { SupabaseProduct } from '@/types/product'

/**
 * 获取商品主图 URL
 * 优先使用 main_image_url，否则使用 image_url，最后使用占位图
 * 
 * @param product 商品对象（可能为 null 或 undefined）
 * @returns 图片 URL
 */
export function getProductImage(product: SupabaseProduct | null | undefined): string {
  // 默认占位图路径
  const placeholderImage = 'https://via.placeholder.com/400x400?text=No+Image'
  
  // 如果商品不存在，返回占位图
  if (!product) {
    return placeholderImage
  }
  
  // 优先使用 main_image_url
  if (product.main_image_url && product.main_image_url.trim() !== '') {
    return product.main_image_url
  }
  
  // 其次使用 image_url（兼容旧数据）
  if (product.image_url && product.image_url.trim() !== '') {
    return product.image_url
  }
  
  // 最后使用 image 字段（兼容 mock 数据）
  if (product.image && product.image.trim() !== '') {
    return product.image
  }
  
  // 否则返回占位图
  return placeholderImage
}

