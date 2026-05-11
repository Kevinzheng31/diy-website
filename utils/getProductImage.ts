// 获取商品图片的辅助函数
import type { SupabaseProduct } from '@/types/product'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'

/**
 * 获取商品主图 URL
 * 优先使用 main_image_url，否则使用 image_url，最后使用本地占位图（禁止外部 URL）
 *
 * @param product 商品对象（可能为 null 或 undefined）
 * @returns 图片 URL
 */
export function getProductImage(product: SupabaseProduct | null | undefined): string {
  if (!product) return PLACEHOLDER_IMAGE
  if (product.main_image_url && product.main_image_url.trim() !== '') return product.main_image_url
  if (product.image_url && product.image_url.trim() !== '') return product.image_url
  if (Array.isArray((product as any).images)) {
    const firstImage = (product as any).images.find(
      (item: any) => item && typeof item.url === 'string' && item.url.trim() !== ''
    )
    if (firstImage?.url) return firstImage.url
  }
  if (Array.isArray(product.gallery) && product.gallery.length > 0) {
    const firstGallery = product.gallery.find((url) => typeof url === 'string' && url.trim() !== '')
    if (firstGallery) return firstGallery
  }
  if (product.image && product.image.trim() !== '') return product.image
  return PLACEHOLDER_IMAGE
}

