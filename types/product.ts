// 统一产品数据结构类型定义

/**
 * Supabase 数据库返回的产品数据格式（snake_case）
 * 支持 ID 为字符串（UUID）或数字
 */
export interface SupabaseProduct {
  id: string | number
  name: string
  brand?: string | null
  category?: string | null
  image?: string | null
  original_price?: number | null
  current_price?: number | null
  rating?: number | null
  reviews?: number | null
  stock?: number | null
  badge?: string | null
  description?: string | null
  is_deal?: boolean | null
  condition?: 'used' | 'like_new' | 'new' | null
  created_at?: string | null
}

/**
 * 规范化的产品数据结构（camelCase）
 * 兼容数据库字段和旧 mock 数据字段
 * ID 可以是字符串（数据库 UUID）或数字（mock 数据）
 */
export interface NormalizedProduct {
  // 基础信息
  id: string | number  // 支持字符串（UUID）和数字
  name: string
  brand: string
  category: string
  
  // 图片
  image: string  // 列表页主图
  images: string[]  // 详情页多图（数据库中没有，需要从 image 生成）
  
  // 价格
  originalPrice: number
  currentPrice: number
  
  // 评价
  rating: number
  reviews: number
  
  // 状态
  stock: number
  badge?: '特价' | '热销' | '新品'
  isDeal?: boolean
  condition?: 'used' | 'like_new' | 'new'
  
  // 详情信息（数据库可能缺少这些字段，提供默认值）
  description: string
  features: string[]  // 从 description 解析或使用默认值
  specs: { [key: string]: string }  // 默认空对象
  
  // 关联
  relatedProducts: (string | number)[]  // 默认空数组，支持字符串和数字 ID
}

/**
 * 将 Supabase 数据库产品转换为规范化格式
 * 
 * @param dbProduct Supabase 返回的产品数据
 * @returns 规范化后的产品数据
 */
export function transformProduct(dbProduct: SupabaseProduct): NormalizedProduct {
  // 处理主图：如果数据库有 image，用于列表页和详情页第一张
  const mainImage = dbProduct.image || 'https://via.placeholder.com/400x400?text=No+Image'
  
  // 生成多图数组：数据库只有单图，将其作为第一张，再添加一些占位图
  const images: string[] = [mainImage]
  // 如果没有多图，至少添加 2-3 张相同的图片作为占位
  if (dbProduct.image) {
    images.push(dbProduct.image) // 第二张使用相同的图片
    images.push(dbProduct.image) // 第三张使用相同的图片
  }
  
  // 处理 badge：转换为允许的类型
  let badge: '特价' | '热销' | '新品' | undefined = undefined
  if (dbProduct.badge) {
    const badgeValue = dbProduct.badge.trim()
    if (badgeValue === '特价' || badgeValue === '热销' || badgeValue === '新品') {
      badge = badgeValue
    }
  }
  
  // 从 description 提取简单的 features（如果 description 包含换行或分隔符）
  const features: string[] = []
  if (dbProduct.description) {
    // 尝试按换行符分割
    const lines = dbProduct.description.split(/[\n\r]+/).filter(line => line.trim().length > 0)
    if (lines.length > 1) {
      // 如果有多行，前几行可能作为 features
      features.push(...lines.slice(0, 3).map(line => line.trim()))
    } else {
      // 如果没有多行，生成一些默认的 features
      features.push('优质产品')
      features.push('性能可靠')
      features.push('值得信赖')
    }
  } else {
    // 如果没有 description，使用默认 features
    features.push('优质产品')
    features.push('性能可靠')
    features.push('值得信赖')
  }
  
  // 返回规范化后的产品数据
  return {
    id: dbProduct.id,
    name: dbProduct.name || '未命名产品',
    brand: dbProduct.brand || '未知品牌',
    category: dbProduct.category || '未分类',
    image: mainImage,
    images: images,
    originalPrice: dbProduct.original_price || 0,
    currentPrice: dbProduct.current_price || 0,
    rating: dbProduct.rating || 0,
    reviews: dbProduct.reviews || 0,
    stock: dbProduct.stock || 0,
    badge: badge,
    isDeal: dbProduct.is_deal || false,
    condition: dbProduct.condition || undefined,
    description: dbProduct.description || '暂无描述',
    features: features,
    specs: {}, // 数据库中没有 specs，使用空对象
    relatedProducts: [] // 数据库中没有相关产品，使用空数组
  }
}

/**
 * 将 mock Product 转换为 NormalizedProduct（兼容性函数）
 * 主要用于统一处理，因为 mock Product 已经符合大部分格式
 */
export function normalizeMockProduct(mockProduct: {
  id: number
  name: string
  brand: string
  category: string
  image: string
  images: string[]
  originalPrice: number
  currentPrice: number
  rating: number
  reviews: number
  stock: number
  badge?: '特价' | '热销' | '新品'
  description: string
  features: string[]
  specs: { [key: string]: string }
  relatedProducts: number[]
}): NormalizedProduct {
  return {
    id: mockProduct.id,
    name: mockProduct.name,
    brand: mockProduct.brand,
    category: mockProduct.category,
    image: mockProduct.image,
    images: mockProduct.images,
    originalPrice: mockProduct.originalPrice,
    currentPrice: mockProduct.currentPrice,
    rating: mockProduct.rating,
    reviews: mockProduct.reviews,
    stock: mockProduct.stock,
    badge: mockProduct.badge,
    description: mockProduct.description,
    features: mockProduct.features,
    specs: mockProduct.specs,
    relatedProducts: mockProduct.relatedProducts
  }
}
