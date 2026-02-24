// 首页内容管理相关的类型定义

/**
 * 轮播横幅
 */
export interface Banner {
  id: string
  title: string
  subtitle?: string | null
  image_url: string
  link_url?: string | null
  order_index: number
  is_active: boolean
  start_time?: string | null
  end_time?: string | null
  created_at: string
  updated_at: string
}

/**
 * 今日特价（使用新的 daily_deals 表结构）
 */
export interface FeaturedDeal {
  id: string
  product_id: string
  original_price?: number | null
  deal_price?: number | null
  discount_percent?: number | null
  saved_amount?: number | null
  sort_order?: number
  order_index?: number
  is_active: boolean
  start_at?: string | null
  end_at?: string | null
  start_time?: string | null
  end_time?: string | null
  created_at: string
  updated_at: string
  // JOIN products 表后的字段
  product?: {
    id: string
    name: string
    image_url?: string | null
    price_current?: number | null
    price_original?: number | null
    status?: string
    stock?: number
  }
}

/**
 * 热销榜
 */
export interface BestSeller {
  id: string
  product_id: string
  rank: number
  created_at: string
  updated_at: string
  // JOIN products 表后的字段
  product?: {
    id: string
    name: string
    image_url?: string | null
    price_current?: number | null
    price_original?: number | null
    status?: string
    stock?: number
  }
}

/**
 * 新品上市
 */
export interface NewProduct {
  id: string
  product_id: string
  order_index: number
  is_active: boolean
  created_at: string
  // JOIN products 表后的字段
  product?: {
    id: string
    name: string
    image_url?: string | null
    price_current?: number | null
    price_original?: number | null
    status?: string
    stock?: number
  }
}

/**
 * 创建/更新新品上市的请求数据
 */
export interface CreateNewProductInput {
  product_id: string
  order_index?: number
  is_active?: boolean
}

export interface UpdateNewProductInput extends Partial<CreateNewProductInput> {
  id: string
}

/**
 * 装机配置推荐
 */
export interface BuildRecommendation {
  id: string
  title: string
  price?: number | null
  description?: string | null
  product_ids: string[] // JSONB 数组
  order_index: number
  created_at: string
  updated_at: string
}

/**
 * 创建/更新轮播的请求数据
 */
export interface CreateBannerInput {
  title: string
  subtitle?: string
  image_url: string
  link_url?: string
  order_index?: number
  is_active?: boolean
  start_time?: string
  end_time?: string
}

export interface UpdateBannerInput extends Partial<CreateBannerInput> {
  id: string
}

/**
 * 创建/更新今日特价的请求数据（使用新的 daily_deals 表结构）
 */
export interface CreateFeaturedDealInput {
  product_id: string
  original_price?: number
  deal_price?: number
  discount_percent?: number
  sort_order?: number
  order_index?: number
  is_active?: boolean
  start_at?: string
  end_at?: string | null
  start_time?: string
  end_time?: string
}

export interface UpdateFeaturedDealInput extends Partial<CreateFeaturedDealInput> {
  id: string
}

/**
 * 创建/更新热销榜的请求数据
 */
export interface CreateBestSellerInput {
  product_id: string
  rank: number
}

export interface UpdateBestSellerInput {
  id: string
  product_id?: string
  rank?: number
}

/**
 * 创建/更新新品上市的请求数据
 */
export interface CreateNewArrivalInput {
  product_id: string
  publish_time?: string
  order_index?: number
}

export interface UpdateNewArrivalInput extends Partial<CreateNewArrivalInput> {
  id: string
}

/**
 * 热销产品
 */
export interface HotProduct {
  id: string
  product_id: string
  order_index: number
  is_active: boolean
  created_at: string
  updated_at: string
  // JOIN products 表后的字段
  product?: {
    id: string
    name: string
    image_url?: string | null
    price_current?: number | null
    price_original?: number | null
    status?: string
    stock?: number
  }
}

/**
 * 创建/更新热销产品的请求数据
 */
export interface CreateHotProductInput {
  product_id: string
  order_index?: number
  is_active?: boolean
}

export interface UpdateHotProductInput extends Partial<CreateHotProductInput> {
  id: string
}

/**
 * 创建/更新装机配置的请求数据
 */
export interface CreateBuildRecommendationInput {
  title: string
  price?: number
  description?: string
  product_ids: string[]
  order_index?: number
}

export interface UpdateBuildRecommendationInput extends Partial<CreateBuildRecommendationInput> {
  id: string
}

