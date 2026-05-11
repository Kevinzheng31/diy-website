// 缁熶竴浜у搧鏁版嵁缁撴瀯绫诲瀷瀹氫箟

/**
 * Supabase 鏁版嵁搴撹繑鍥炵殑浜у搧鏁版嵁鏍煎紡锛坰nake_case锛?
 * 鏀寔 ID 涓哄瓧绗︿覆锛圲UID锛夋垨鏁板瓧
 * 鏀寔 JOIN categories 琛ㄨ幏鍙栧垎绫讳俊鎭?
 * 
 * 娉ㄦ剰锛歱roducts.category 瀛楁宸插垹闄わ紝鎵€鏈夊垎绫讳俊鎭€氳繃 category_id JOIN categories 琛ㄨ幏鍙?
 */
export interface SupabaseProduct {
  id: string | number
  name: string
  name_zh?: string | null
  name_en?: string | null
  name_en_manual?: boolean
  brand?: string | null
  category_id: string  // categories 琛ㄧ殑澶栭敭锛圢OT NULL锛?
  category?: string | null  // 浠?API 杩斿洖鏃讹紝鍊间负 categories.name锛堢敤浜庡墠绔樉绀猴級
  category_slug?: string | null  // 浠?categories 琛?JOIN 鑾峰彇鐨?slug锛圓PI 杩斿洖鏃讹級
  /** 浜у搧鍩燂紝鏁版嵁搴撶湡瀹炲瓧娈典负 domain锛涘吋瀹规棫浠ｇ爜閲岀殑 product_domain */
  domain?: 'part' | 'build' | 'peripheral' | 'parts' | 'builds' | 'peripherals' | null
  product_domain?: 'part' | 'build' | 'peripheral' | null  // @deprecated 鐢?domain
  image?: string | null  // 鍏煎 mock 鏁版嵁
  image_url?: string | null  // 鏁版嵁搴撳瓧娈靛悕锛堝吋瀹规棫瀛楁锛?
  main_image_url?: string | null  // 商品主图 URL（新字段）
  images?: Array<{ url?: string | null; alt?: string | null; sort_order?: number | null }> | null
  gallery?: string[] | null  // 商品图片画廊（JSONB 数组）  // 鍟嗗搧鍥剧墖鐢诲粖锛圝SONB 鏁扮粍锛?
  original_price?: number | null
  price_original?: number | null  // 鏁版嵁搴撳瓧娈靛悕
  current_price?: number | null
  price_current?: number | null  // 鏁版嵁搴撳瓧娈靛悕
  // reviews 瀛楁鍦ㄦ暟鎹簱涓笉瀛樺湪锛屽凡鍒犻櫎
  stock?: number | null
  /** 缁熶竴涓婁笅绾垮瓧娈碉細true 涓婃灦锛宖alse 涓嬫灦 */
  is_active?: boolean | null
  /** @deprecated 宸插簾寮冿紝鐢?is_active锛涗繚鐣欏吋瀹?*/
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED' | null
  scheduled_at?: string | null
  /**
   * 娲剧敓鐘舵€侊紙缁熶竴鐘舵€佹ā鍨嬶級
   * 
   * MVP 绋冲畾鎬т慨澶嶏細鍙湁涓ょ娲剧敓鐘舵€?
   * - ON_SALE: 涓婃灦涓斿彲鍞紙status = ON_SALE AND stock > 0锛?
   * - OFF_SALE: 涓嶅彲鍞紙鍏朵粬鎵€鏈夋儏鍐碉級
   */
  derived_status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'
  description?: string | null
  description_zh?: string | null
  description_en?: string | null
  description_en_manual?: boolean
  subtitle?: string | null
  subtitle_zh?: string | null
  subtitle_en?: string | null
  subtitle_en_manual?: boolean
  // is_deal 瀛楁鍦ㄦ暟鎹簱涓笉瀛樺湪锛屽凡鍒犻櫎
  // condition 瀛楁鍦ㄦ暟鎹簱涓笉瀛樺湪锛屽凡鍒犻櫎
  created_at?: string | null
  // specs JSONB 瀛楁锛屽瓨鍌ㄥ晢鍝佽鏍煎弬鏁?
  specs?: Record<string, unknown> | null
  // JOIN categories 琛ㄧ殑鏁版嵁
  categories?: Array<{
    id: string
    name: string
    slug?: string
  }> | null
}

/**
 * 褰撴棩鏈夋晥鐨勪粖鏃ョ壒浠疯褰曪紙鐢ㄤ簬鍟嗗搧璇︽儏椤佃鐩栧睍绀猴級
 * 褰?daily_deals.is_active=true 涓斿綋鍓嶆椂闂村湪 start_at~end_at 鍐呮椂浣跨敤
 */
export interface ActiveDailyDeal {
  original_price: number
  deal_price: number
  discount_percent: number
  saved_amount: number
}

/**
 * 鍟嗗搧鎴愯壊/鐘舵€佺被鍨?
 */
export type ProductCondition = 'new' | 'like_new' | 'refurbished' | 'used'

/**
 * 鍟嗗搧鎴愯壊淇℃伅
 */
export interface ProductConditionInfo {
  condition: ProductCondition  // 鎴愯壊绫诲瀷
  conditionNote?: string  // 鎴愯壊璇存槑锛堝锛氳交寰娇鐢ㄧ棔杩癸級
  hasDefects?: boolean  // 鏄惁鏈夌憰鐤?
  defectsNote?: string  // 鐟曠柕璇存槑
  missingAccessories?: boolean  // 鏄惁缂哄皯閰嶄欢
  missingAccessoriesNote?: string  // 缂哄皯閰嶄欢璇存槑
  warrantyNote?: string  // 淇濅慨璇存槑
  supportReturn?: boolean  // 鏄惁鏀寔閫€鎹?
}

/**
 * 瑙勮寖鍖栫殑浜у搧鏁版嵁缁撴瀯锛坈amelCase锛?
 * 鍏煎鏁版嵁搴撳瓧娈靛拰鏃?mock 鏁版嵁瀛楁
 * ID 鍙互鏄瓧绗︿覆锛堟暟鎹簱 UUID锛夋垨鏁板瓧锛坢ock 鏁版嵁锛?
 */
export interface NormalizedProduct {
  // 鍩虹淇℃伅
  id: string | number  // 鏀寔瀛楃涓诧紙UUID锛夊拰鏁板瓧
  name: string
  subtitle?: string  // 鍓爣棰橈紙鍙€夛級
  brand: string
  category: string
  categorySlug?: string  // 鍒嗙被 slug锛岀敤浜庨摼鎺?
  productDomain?: 'part' | 'build' | 'peripheral'  // 浜у搧鍩燂細鐢佃剳閰嶄欢/鏁存満閰嶇疆/澶栬璁惧
  skuType?: 'product' | 'super_deal'  // SKU 绫诲瀷锛氭櫘閫氬晢鍝佹垨瓒呯骇鐗规儬
  
  // 鍥剧墖
  image: string  // 鍒楄〃椤典富鍥?
  images: string[]  // 璇︽儏椤靛鍥撅紙鏁版嵁搴撲腑娌℃湁锛岄渶瑕佷粠 image 鐢熸垚锛?
  
  // 浠锋牸
  originalPrice: number
  currentPrice: number
  
  // 鐘舵€?
  stock: number
  status?: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'  // 缁熶竴鍟嗗搧鐘舵€佹灇涓?
  scheduled_at?: string | null  // 瀹氭椂涓婃灦鏃堕棿锛堜粎褰?status = SCHEDULED 鏃朵娇鐢級
  derived_status?: 'ON_SALE' | 'SOLD_OUT' | 'OFF_SALE' | 'SCHEDULED'  // 娲剧敓鐘舵€侊紙缁熶竴鐘舵€佹ā鍨嬶級
  badge?: string  // 鏁版嵁搴撲腑娌℃湁锛屽浐瀹氫负 undefined
  isDeal?: boolean  // 鏁版嵁搴撲腑娌℃湁锛岄€氳繃 price_original > price_current 璁＄畻
  
  // 鍟嗗搧鎴愯壊淇℃伅锛堜粠 specs 涓彁鍙栨垨榛樿涓烘柊鍝侊級
  conditionInfo?: ProductConditionInfo
  
  // 璇︽儏淇℃伅锛堟暟鎹簱鍙兘缂哄皯杩欎簺瀛楁锛屾彁渚涢粯璁ゅ€硷級
  description: string
  features: string[]  // 浠?description 瑙ｆ瀽鎴栦娇鐢ㄩ粯璁ゅ€?
  specs: { [key: string]: string }  // 榛樿绌哄璞?
  
  // 鍏宠仈
  relatedProducts: (string | number)[]  // 榛樿绌烘暟缁勶紝鏀寔瀛楃涓插拰鏁板瓧 ID
}

/**
 * 浠?specs 涓彁鍙栧晢鍝佹垚鑹蹭俊鎭?
 */
function extractConditionInfo(specs: any): ProductConditionInfo | undefined {
  if (!specs || typeof specs !== 'object') {
    return undefined
  }
  
  // 灏濊瘯浠?specs 涓彁鍙栨垚鑹茬浉鍏冲瓧娈?
  const conditionValue = specs.condition || specs['鍟嗗搧鎴愯壊'] || specs['鎴愯壊']
  
  // 濡傛灉娌℃湁鎴愯壊淇℃伅锛岃繑鍥?undefined锛堥粯璁や负鏂板搧锛?
  if (!conditionValue) {
    return undefined
  }
  
  // 瑙ｆ瀽鎴愯壊绫诲瀷
  let condition: ProductCondition = 'new'
  const conditionStr = String(conditionValue).toLowerCase()
  
  if (conditionStr.includes('浜屾墜') || conditionStr.includes('used')) {
    condition = 'used'
  } else if (conditionStr.includes('缈绘柊') || conditionStr.includes('refurbished') || conditionStr.includes('refurb')) {
    condition = 'refurbished'
  } else if (conditionStr.includes('open box') || conditionStr.includes('鍑嗘柊') || conditionStr.includes('like new') || conditionStr.includes('like_new')) {
    condition = 'like_new'
  }
  
  return {
    condition,
    conditionNote: specs.conditionNote || specs['condition_note'] || specs['usage_note'],
    hasDefects: specs.hasDefects === true || specs.has_defects === true,
    defectsNote: specs.defectsNote || specs['defects_note'],
    missingAccessories: specs.missingAccessories === true || specs.missing_accessories === true || specs['missingAccessories'] === true,
    missingAccessoriesNote: specs.missingAccessoriesNote || specs['missing_accessories_note'],
    warrantyNote: specs.warrantyNote || specs['warranty_note'],
    supportReturn: specs.supportReturn !== false && specs.support_return !== false,
  }
}

/**
 * 灏?Supabase 鏁版嵁搴撲骇鍝佽浆鎹负瑙勮寖鍖栨牸寮?
 * 
 * @param dbProduct Supabase 杩斿洖鐨勪骇鍝佹暟鎹?
 * @returns 瑙勮寖鍖栧悗鐨勪骇鍝佹暟鎹?
 */
export function transformProduct(dbProduct: SupabaseProduct): NormalizedProduct {
  // 澶勭悊涓诲浘锛氫紭鍏堜娇鐢?main_image_url锛屽叾娆′娇鐢?image_url锛屾渶鍚庝娇鐢?image
  const firstImageFromImages =
    Array.isArray(dbProduct.images)
      ? dbProduct.images.find((img) => typeof img?.url === 'string' && img.url.trim().length > 0)?.url || null
      : null

  const mainImage =
    dbProduct.main_image_url ||
    dbProduct.image_url ||
    firstImageFromImages ||
    dbProduct.image ||
    '/images/placeholder.png'
  
  // 澶勭悊鍒嗙被锛氫紭鍏堜娇鐢?categories[0].name锛岀劧鍚?fallback 鍒?category锛屾渶鍚?'鏈垎绫?
  let categoryName = 'Uncategorized'
  let categorySlug = ''
  if (dbProduct.categories && Array.isArray(dbProduct.categories) && dbProduct.categories.length > 0) {
    // 浼樺厛浣跨敤 categories 鏁扮粍
    categoryName = dbProduct.categories[0].name || 'Uncategorized'
    categorySlug = dbProduct.categories[0].slug || ''
  } else if (dbProduct.category) {
    // 鍏舵浣跨敤 category 瀛楁锛堝彲鑳芥槸瀛楃涓叉垨瀵硅薄锛?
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
  
  // 濡傛灉娌℃湁 slug锛屼粠鍒嗙被鍚嶇О鐢熸垚
  if (!categorySlug) {
    categorySlug = dbProduct.category_slug || categoryName.toLowerCase().replace(/\s+/g, '-')
  }
  
  // 鐢熸垚澶氬浘鏁扮粍锛氫紭鍏堜娇鐢?gallery锛屽惁鍒欎娇鐢ㄤ富鍥?
  let images: string[] = []
  if (dbProduct.gallery && Array.isArray(dbProduct.gallery) && dbProduct.gallery.length > 0) {
    // 浣跨敤 gallery 鏁扮粍
    images = dbProduct.gallery
    // 濡傛灉 gallery 涓病鏈変富鍥撅紝灏嗕富鍥炬坊鍔犲埌绗竴寮?
    if (!images.includes(mainImage)) {
      images = [mainImage, ...images]
    }
  } else {
    const imageUrlsFromImages =
      Array.isArray(dbProduct.images)
        ? dbProduct.images
            .map((img) => (typeof img?.url === 'string' ? img.url.trim() : ''))
            .filter(Boolean) as string[]
        : []
    images = imageUrlsFromImages.length > 0 ? imageUrlsFromImages : [mainImage]
    if (!images.includes(mainImage)) {
      images = [mainImage, ...images]
    }
  }
  
  // badge 瀛楁宸蹭粠鏁版嵁搴撲腑绉婚櫎锛屼笉鍐嶅鐞?
  
  // 浠?description 鎻愬彇绠€鍗曠殑 features锛堝鏋?description 鍖呭惈鎹㈣鎴栧垎闅旂锛?
  const features: string[] = []
  if (dbProduct.description) {
    // 灏濊瘯鎸夋崲琛岀鍒嗗壊
    const lines = dbProduct.description.split(/[\n\r]+/).filter(line => line.trim().length > 0)
    if (lines.length > 1) {
      // 濡傛灉鏈夊琛岋紝鍓嶅嚑琛屽彲鑳戒綔涓?features
      features.push(...lines.slice(0, 5).map(line => line.trim()))
    }
  }
  
  // 澶勭悊浠锋牸锛氫紭鍏堜娇鐢?price_* 瀛楁锛屽叾娆′娇鐢?*_price 瀛楁
  const originalPrice = dbProduct.price_original ?? dbProduct.original_price ?? 0
  const currentPrice = dbProduct.price_current ?? dbProduct.current_price ?? 0

  // 澶勭悊 specs锛氬皢 JSONB 瀵硅薄杞崲涓哄瓧绗︿覆閿€煎
  let specs: { [key: string]: string } = {}
  if (dbProduct.specs && typeof dbProduct.specs === 'object') {
    // 閬嶅巻 specs 瀵硅薄锛屽皢鍊艰浆鎹负瀛楃涓?
    Object.entries(dbProduct.specs as object).forEach(([key, value]) => {
      // 璺宠繃鎴愯壊鐩稿叧鐨勫唴閮ㄥ瓧娈?
      if (['condition', 'conditionNote', 'hasDefects', 'defectsNote', 'missingAccessories', 'missingAccessoriesNote', 'warrantyNote', 'supportReturn'].includes(key)) {
        return
      }
      if (value !== null && value !== undefined) {
        specs[key] = String(value)
      }
    })
  }

  // 鎻愬彇鍟嗗搧鎴愯壊淇℃伅
  const conditionInfo = extractConditionInfo(dbProduct.specs)

  // 浜у搧鍩燂細鏁版嵁搴撶湡瀹炲瓧娈典负 domain锛屽吋瀹规棫瀛楁 product_domain
  const productDomain = (dbProduct as any).domain ?? dbProduct.product_domain ?? 'part'

  // 杩斿洖瑙勮寖鍖栧悗鐨勪骇鍝佹暟鎹?
  return {
    id: dbProduct.id,
    name: dbProduct.name || 'Unnamed Product',
    brand: dbProduct.brand || '鏈煡鍝佺墝',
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
 * 灏?mock Product 杞崲涓?NormalizedProduct锛堝吋瀹规€у嚱鏁帮級
 * 涓昏鐢ㄤ簬缁熶竴澶勭悊锛屽洜涓?mock Product 宸茬粡绗﹀悎澶ч儴鍒嗘牸寮?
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
  badge?: string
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




