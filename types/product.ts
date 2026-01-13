// 统一产品数据结构类型定义

/**
 * Supabase 数据库返回的产品数据格式（snake_case）
 * 支持 ID 为字符串（UUID）或数字
 * 支持 JOIN categories 表获取分类信息
 * 
 * 注意：products.category 字段已删除，所有分类信息通过 category_id JOIN categories 表获取
 */
export interface SupabaseProduct {
  id: string | number
  name: string
  brand?: string | null
  category_id: string  // categories 表的外键（NOT NULL）
  category?: string | null  // 从 API 返回时，值为 categories.name（用于前端显示）
  category_slug?: string | null  // 从 categories 表 JOIN 获取的 slug（API 返回时）
  image?: string | null  // 兼容 mock 数据
  image_url?: string | null  // 数据库字段名（兼容旧字段）
  main_image_url?: string | null  // 商品主图 URL（新字段）
  gallery?: string[] | null  // 商品图片画廊（JSONB 数组）
  original_price?: number | null
  price_original?: number | null  // 数据库字段名
  current_price?: number | null
  price_current?: number | null  // 数据库字段名
  // reviews 字段在数据库中不存在，已删除
  stock?: number | null
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED' | null  // 统一商品状态枚举
  scheduled_at?: string | null  // 定时上架时间（仅当 status = SCHEDULED 时使用）
  derived_status?: 'ON_SALE' | 'SOLD_OUT' | 'OFF_SALE' | 'SCHEDULED'  // 派生状态（统一状态模型）
  description?: string | null
  // is_deal 字段在数据库中不存在，已删除
  // condition 字段在数据库中不存在，已删除
  created_at?: string | null
  // JOIN categories 表的数据
  categories?: Array<{
    id: string
    name: string
    slug?: string
  }> | null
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
  
  // 评价（数据库中不存在这些字段，使用默认值）
  rating: number  // 数据库中没有，固定为 0
  reviews: number  // 数据库中没有，固定为 0
  
  // 状态
  stock: number
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'  // 统一商品状态枚举
  scheduled_at?: string | null  // 定时上架时间（仅当 status = SCHEDULED 时使用）
  derived_status?: 'ON_SALE' | 'SOLD_OUT' | 'OFF_SALE' | 'SCHEDULED'  // 派生状态（统一状态模型）
  badge?: '特价' | '热销' | '新品'  // 数据库中没有，固定为 undefined
  isDeal?: boolean  // 数据库中没有，通过 price_original > price_current 计算
  condition?: 'used' | 'like_new' | 'new'  // 数据库中没有，固定为 undefined
  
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
  // 处理主图：优先使用 main_image_url，其次使用 image_url，最后使用 image
  const mainImage = dbProduct.main_image_url || dbProduct.image_url || dbProduct.image || 'https://via.placeholder.com/400x400?text=No+Image'
  
  // 处理分类：优先使用 categories[0].name，然后 fallback 到 category，最后 '未分类'
  let categoryName = '未分类'
  if (dbProduct.categories && Array.isArray(dbProduct.categories) && dbProduct.categories.length > 0) {
    // 优先使用 categories 数组
    categoryName = dbProduct.categories[0].name || '未分类'
  } else if (dbProduct.category) {
    // 其次使用 category 字段（可能是字符串或对象）
    if (typeof dbProduct.category === 'string') {
      categoryName = dbProduct.category
    } else if (
      typeof dbProduct.category === 'object' &&
      dbProduct.category !== null &&
      'name' in dbProduct.category
    ) {
      categoryName = (dbProduct.category as any).name
    }
  }
  
  // 生成多图数组：优先使用 gallery，否则使用主图
  let images: string[] = []
  if (dbProduct.gallery && Array.isArray(dbProduct.gallery) && dbProduct.gallery.length > 0) {
    // 使用 gallery 数组
    images = dbProduct.gallery
    // 如果 gallery 中没有主图，将主图添加到第一张
    if (!images.includes(mainImage)) {
      images = [mainImage, ...images]
    }
  } else {
    // 如果没有 gallery，使用主图并添加占位图
    images = [mainImage]
    if (dbProduct.image) {
      images.push(dbProduct.image) // 第二张使用相同的图片
      images.push(dbProduct.image) // 第三张使用相同的图片
    }
  }
  
  // badge 字段已从数据库中移除，不再处理
  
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
  
  // 处理价格：优先使用 price_* 字段，其次使用 *_price 字段
  const originalPrice = dbProduct.price_original ?? dbProduct.original_price ?? 0
  const currentPrice = dbProduct.price_current ?? dbProduct.current_price ?? 0

  // 返回规范化后的产品数据
  return {
    id: dbProduct.id,
    name: dbProduct.name || '未命名产品',
    brand: dbProduct.brand || '未知品牌',
    category: categoryName, // 使用处理后的分类名称
    image: mainImage,
    images: images,
    originalPrice: originalPrice,
    currentPrice: currentPrice,
    rating: 0, // rating 字段在数据库中不存在，固定为 0
    reviews: 0, // reviews 字段在数据库中不存在，固定为 0
    stock: dbProduct.stock || 0,
    status: (dbProduct.status as 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED') || 'ON_SALE',  // 统一状态枚举，默认为ON_SALE
    scheduled_at: dbProduct.scheduled_at || null,  // 定时上架时间
    derived_status: dbProduct.derived_status,  // 派生状态（统一状态模型）
    badge: undefined, // badge 字段在数据库中不存在，固定为 undefined
    // isDeal 和 condition 字段在数据库中不存在，通过价格计算或使用默认值
    isDeal: originalPrice > currentPrice && originalPrice > 0, // 通过价格判断是否为特惠
    condition: undefined, // condition 字段在数据库中不存在，固定为 undefined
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
