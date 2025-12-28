import type { Product } from '@/data/products'

export function searchProducts(products: Product[], query: string): Product[] {
  if (!query || query.trim() === '') return products

  const q = query.toLowerCase().trim()

  return products.filter((p) => {
    // 搜索产品名称
    if (p.name.toLowerCase().includes(q)) return true

    // 搜索描述
    if (p.description?.toLowerCase().includes(q)) return true

    // 搜索分类
    if (p.category?.toLowerCase().includes(q)) return true

    // 搜索品牌
    if (p.brand?.toLowerCase().includes(q)) return true

    // 搜索标签（badge）
    if (p.badge?.toLowerCase().includes(q)) return true

    // 搜索规格信息（可选，如果需要更精确的搜索）
    if (p.features && p.features.some(feature => feature.toLowerCase().includes(q))) {
      return true
    }

    return false
  })
}

