// 棣栭〉鍐呭绠＄悊鐩稿叧鐨勭被鍨嬪畾涔?

/**
 * 杞挱妯箙
 */
export interface Banner {
  id: string
  title: string
  title_zh?: string | null
  title_en?: string | null
  title_en_manual?: boolean
  subtitle?: string | null
  subtitle_zh?: string | null
  subtitle_en?: string | null
  subtitle_en_manual?: boolean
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
 * 浠婃棩鐗逛环锛堜娇鐢ㄦ柊鐨?daily_deals 琛ㄧ粨鏋勶級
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
  // JOIN products 琛ㄥ悗鐨勫瓧娈?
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
 * 鐑攢姒?
 */
export interface BestSeller {
  id: string
  product_id: string
  rank: number
  created_at: string
  updated_at: string
  // JOIN products 琛ㄥ悗鐨勫瓧娈?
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
 * 鏂板搧涓婂競
 */
export interface NewProduct {
  id: string
  product_id: string
  order_index: number
  is_active: boolean
  created_at: string
  // JOIN products 琛ㄥ悗鐨勫瓧娈?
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
 * 鍒涘缓/鏇存柊鏂板搧涓婂競鐨勮姹傛暟鎹?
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
 * 瑁呮満閰嶇疆鎺ㄨ崘
 */
export interface BuildRecommendation {
  id: string
  title: string
  title_zh?: string | null
  title_en?: string | null
  title_en_manual?: boolean
  subtitle?: string | null
  subtitle_zh?: string | null
  subtitle_en?: string | null
  subtitle_en_manual?: boolean
  description?: string | null
  description_zh?: string | null
  description_en?: string | null
  description_en_manual?: boolean
  cover_image?: string | null
  price?: number | null
  price_current?: number | null
  price_original?: number | null
  is_active?: boolean
  category_id?: string | null
  spec?: Record<string, string> | null
  product_ids?: string[] // JSONB 鏁扮粍锛堟棫缁撴瀯鍏煎锛?  order_index: number
  created_at: string
  updated_at: string
}

/**
 * 鍒涘缓/鏇存柊杞挱鐨勮姹傛暟鎹?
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
 * 鍒涘缓/鏇存柊浠婃棩鐗逛环鐨勮姹傛暟鎹紙浣跨敤鏂扮殑 daily_deals 琛ㄧ粨鏋勶級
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
 * 鍒涘缓/鏇存柊鐑攢姒滅殑璇锋眰鏁版嵁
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
 * 鍒涘缓/鏇存柊鏂板搧涓婂競鐨勮姹傛暟鎹?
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
 * 鐑攢浜у搧
 */
export interface HotProduct {
  id: string
  product_id: string
  order_index: number
  is_active: boolean
  created_at: string
  updated_at: string
  // JOIN products 琛ㄥ悗鐨勫瓧娈?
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
 * 鍒涘缓/鏇存柊鐑攢浜у搧鐨勮姹傛暟鎹?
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
 * 鍒涘缓/鏇存柊瑁呮満閰嶇疆鐨勮姹傛暟鎹?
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


