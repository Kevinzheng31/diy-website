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
  /** 产品域，数据库真实字段为 domain；兼容旧代码里的 product_domain */
  domain?: 'part' | 'build' | 'peripheral' | 'parts' | 'builds' | 'peripherals' | null
  product_domain?: 'part' | 'build' | 'peripheral' | null  // @deprecated 用 domain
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
  /** 统一上下线字段：true 上架，false 下架 */
  is_active?: boolean | null
  /** @deprecated 已废弃，用 is_active；保留兼容 */
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED' | null
  scheduled_at?: string | null
  /**
   * 派生状态（统一状态模型）
   * 
   * MVP 稳定性修复：只有两种派生状态
   * - ON_SALE: 上架且可售（status = ON_SALE AND stock > 0）
   * - OFF_SALE: 不可售（其他所有情况）
   */
  derived_status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'
  description?: string | null
  // is_deal 字段在数据库中不存在，已删除
  // condition 字段在数据库中不存在，已删除
  created_at?: string | null
  // specs JSONB 字段，存储商品规格参数
  specs?: Record<string, unknown> | null
  // JOIN categories 表的数据
  categories?: Array<{
    id: string
    name: string
    slug?: string
  }> | null
}

/**
 * 当日有效的今日特价记录（用于商品详情页覆盖展示）
 * 当 daily_deals.is_active=true 且当前时间在 start_at~end_at 内时使用
 */
export interface ActiveDailyDeal {
  original_price: number
  deal_price: number
  discount_percent: number
  saved_amount: number
}

/**
 * 商品成色/状态类型
 */
export type ProductCondition = 'new' | 'like_new' | 'refurbished' | 'used'

/**
 * 商品成色信息
 */
export interface ProductConditionInfo {
  condition: ProductCondition  // 成色类型
  conditionNote?: string  // 成色说明（如：轻微使用痕迹）
  hasDefects?: boolean  // 是否有瑕疵
  defectsNote?: string  // 瑕疵说明
  missingAccessories?: boolean  // 是否缺少配件
  missingAccessoriesNote?: string  // 缺少配件说明
  warrantyNote?: string  // 保修说明
  supportReturn?: boolean  // 是否支持退换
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
  subtitle?: string  // 副标题（可选）
  brand: string
  category: string
  categorySlug?: string  // 分类 slug，用于链接
  productDomain?: 'part' | 'build' | 'peripheral'  // 产品域：电脑配件/整机配置/外设设备
  skuType?: 'product' | 'super_deal'  // SKU 类型：普通商品或超级特惠
  
  // 图片
  image: string  // 列表页主图
  images: string[]  // 详情页多图（数据库中没有，需要从 image 生成）
  
  // 价格
  originalPrice: number
  currentPrice: number
  
  // 状态
  stock: number
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'  // 统一商品状态枚举
  scheduled_at?: string | null  // 定时上架时间（仅当 status = SCHEDULED 时使用）
  derived_status?: 'ON_SALE' | 'SOLD_OUT' | 'OFF_SALE' | 'SCHEDULED'  // 派生状态（统一状态模型）
  badge?: '特价' | '热销' | '新品'  // 数据库中没有，固定为 undefined
  isDeal?: boolean  // 数据库中没有，通过 price_original > price_current 计算
  
  // 商品成色信息（从 specs 中提取或默认为新品）
  conditionInfo?: ProductConditionInfo
  
  // 详情信息（数据库可能缺少这些字段，提供默认值）
  description: string
  features: string[]  // 从 description 解析或使用默认值
  specs: { [key: string]: string }  // 默认空对象
  
  // 关联
  relatedProducts: (string | number)[]  // 默认空数组，支持字符串和数字 ID
}

/**
 * 从 specs 中提取商品成色信息
 */
function extractConditionInfo(specs: any): ProductConditionInfo | undefined {
  if (!specs || typeof specs !== 'object') {
    return undefined
  }
  
  // 尝试从 specs 中提取成色相关字段
  const conditionValue = specs.condition || specs['商品成色'] || specs['成色']
  
  // 如果没有成色信息，返回 undefined（默认为新品）
  if (!conditionValue) {
    return undefined
  }
  
  // 解析成色类型
  let condition: ProductCondition = 'new'
  const conditionStr = String(conditionValue).toLowerCase()
  
  if (conditionStr.includes('二手') || conditionStr.includes('used')) {
    condition = 'used'
  } else if (conditionStr.includes('翻新') || conditionStr.includes('refurbished') || conditionStr.includes('refurb')) {
    condition = 'refurbished'
  } else if (conditionStr.includes('开箱') || conditionStr.includes('准新') || conditionStr.includes('like new') || conditionStr.includes('like_new')) {
    condition = 'like_new'
  }
  
  return {
    condition,
    conditionNote: specs.conditionNote || specs['成色说明'] || specs['使用痕迹'],
    hasDefects: specs.hasDefects === true || specs['有瑕疵'] === '是',
    defectsNote: specs.defectsNote || specs['瑕疵说明'],
    missingAccessories: specs.missingAccessories === true || specs['缺少配件'] === '是',
    missingAccessoriesNote: specs.missingAccessoriesNote || specs['缺少配件说明'],
    warrantyNote: specs.warrantyNote || specs['保修说明'],
    supportReturn: specs.supportReturn !== false && specs['支持退换'] !== '否'
  }
}

/**
 * 将 Supabase 数据库产品转换为规范化格式
 * 
 * @param dbProduct Supabase 返回的产品数据
 * @returns 规范化后的产品数据
 */
export function transformProduct(dbProduct: SupabaseProduct): NormalizedProduct {
  // 处理主图：优先使用 main_image_url，其次使用 image_url，最后使用 image
  const mainImage = dbProduct.main_image_url || dbProduct.image_url || dbProduct.image || '/images/placeholder.png'
  
  // 处理分类：优先使用 categories[0].name，然后 fallback 到 category，最后 '未分类'
  let categoryName = '未分类'
  let categorySlug = ''
  if (dbProduct.categories && Array.isArray(dbProduct.categories) && dbProduct.categories.length > 0) {
    // 优先使用 categories 数组
    categoryName = dbProduct.categories[0].name || '未分类'
    categorySlug = dbProduct.categories[0].slug || ''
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
  
  // 如果没有 slug，从分类名称生成
  if (!categorySlug) {
    categorySlug = dbProduct.category_slug || categoryName.toLowerCase().replace(/\s+/g, '-')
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
    // 如果没有 gallery，只使用主图
    images = [mainImage]
  }
  
  // badge 字段已从数据库中移除，不再处理
  
  // 从 description 提取简单的 features（如果 description 包含换行或分隔符）
  const features: string[] = []
  if (dbProduct.description) {
    // 尝试按换行符分割
    const lines = dbProduct.description.split(/[\n\r]+/).filter(line => line.trim().length > 0)
    if (lines.length > 1) {
      // 如果有多行，前几行可能作为 features
      features.push(...lines.slice(0, 5).map(line => line.trim()))
    }
  }
  
  // 处理价格：优先使用 price_* 字段，其次使用 *_price 字段
  const originalPrice = dbProduct.price_original ?? dbProduct.original_price ?? 0
  const currentPrice = dbProduct.price_current ?? dbProduct.current_price ?? 0

  // 处理 specs：将 JSONB 对象转换为字符串键值对
  let specs: { [key: string]: string } = {}
  if (dbProduct.specs && typeof dbProduct.specs === 'object') {
    // 遍历 specs 对象，将值转换为字符串
    Object.entries(dbProduct.specs as object).forEach(([key, value]) => {
      // 跳过成色相关的内部字段
      if (['condition', 'conditionNote', 'hasDefects', 'defectsNote', 'missingAccessories', 'missingAccessoriesNote', 'warrantyNote', 'supportReturn'].includes(key)) {
        return
      }
      if (value !== null && value !== undefined) {
        specs[key] = String(value)
      }
    })
  }

  // 提取商品成色信息
  const conditionInfo = extractConditionInfo(dbProduct.specs)

  // 产品域：数据库真实字段为 domain，兼容旧字段 product_domain
  const productDomain = (dbProduct as any).domain ?? dbProduct.product_domain ?? 'part'

  // 返回规范化后的产品数据
  return {
    id: dbProduct.id,
    name: dbProduct.name || '未命名产品',
    brand: dbProduct.brand || '未知品牌',
    category: categoryName,
    categorySlug: categorySlug,
    productDomain: productDomain as 'part' | 'build' | 'peripheral',
    image: mainImage,
    images: images,
    originalPrice: originalPrice,
    currentPrice: currentPrice,
    stock: dbProduct.stock || 0,
    status: (dbProduct.status as 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED') || 'ON_SALE',
    scheduled_at: dbProduct.scheduled_at || null,
    derived_status: dbProduct.derived_status,
    badge: undefined,
    isDeal: originalPrice > currentPrice && originalPrice > 0,
    conditionInfo: conditionInfo,
    description: dbProduct.description || '',
    features: features,
    specs: specs,
    relatedProducts: []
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
    stock: mockProduct.stock,
    badge: mockProduct.badge,
    description: mockProduct.description,
    features: mockProduct.features,
    specs: mockProduct.specs,
    relatedProducts: mockProduct.relatedProducts
  }
}
