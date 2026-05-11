// 鏈嶅姟绔骇鍝佸姞杞藉伐鍏峰嚱鏁?
// 鐢ㄤ簬 Next.js 鏈嶅姟绔粍浠朵腑鍔犺浇浜у搧

import { transformProduct, NormalizedProduct, SupabaseProduct, ProductCondition, ActiveDailyDeal } from '@/types/product'
import { getProductById, type Product as MockProduct } from '@/data/products'
import { normalizeMockProduct } from '@/types/product'
import { supabaseServer } from '@/lib/supabaseServer'
import { getDerivedStatus } from '@/utils/productAvailability'

/** 鍟嗗搧璇︽儏椤佃繑鍥烇細鍩虹鍟嗗搧 + 褰撴棩鏈夋晥浠婃棩鐗逛环锛堣嫢鏈夛級 */
export interface ProductWithActiveDeal {
  product: NormalizedProduct | null
  activeDeal: ActiveDailyDeal | null
}

/**
 * 浠庢暟鎹簱鍔犺浇鍗曚釜浜у搧锛堟湇鍔＄锛?
 * @param id 浜у搧ID锛堝瓧绗︿覆鎴栨暟瀛楋紝鏀寔 UUID锛?
 * @returns 瑙勮寖鍖栧悗鐨勪骇鍝佹暟鎹紝濡傛灉涓嶅瓨鍦ㄨ繑鍥?null
 */
export async function loadProductFromDatabaseServer(id: string | number): Promise<NormalizedProduct | null> {
  try {
    // 浣跨敤涓?/api/products 璺敱涓€鑷寸殑鏌ヨ璇硶
    // category:categories!category_id 杩斿洖鍗曚釜瀵硅薄锛堣€屼笉鏄暟缁勶級
    const { data, error } = await supabaseServer
      .from('products')
      .select(`
        id,
        name,
        brand,
        category_id,
        description,
        price_original,
        price_current,
        stock,
        is_active,
        scheduled_at,
        image_url,
        main_image_url,
        images,
        gallery,
        specs,
        created_at,
        domain,
        category:categories!products_category_id_fkey (
          id,
          name,
          slug,
          domain
        )
      `)
      .eq('id', id)  // Supabase 浼氳嚜鍔ㄥ鐞嗗瓧绗︿覆鍜屾暟瀛楃被鍨?
      .maybeSingle()

    if (error) {
      console.error('[productLoaderServer] 鏌ヨ閿欒:', error)
      return null
    }
    
    if (!data) {
      console.log('[productLoaderServer] 鏈壘鍒板晢鍝?', id)
      return null
    }

    // 澶勭悊鍒嗙被锛歋upabase 浣跨敤 category:categories!category_id 璇硶鏃?
    // 杩斿洖鐨勬槸鍗曚釜瀵硅薄 { id, name, slug }锛岃€屼笉鏄暟缁?
    const processedData: SupabaseProduct = {
      ...data,
      // 濡傛灉 category 鏄璞′笖鏈?name锛屾彁鍙栧垎绫诲悕绉?
      category: data.category && typeof data.category === 'object' && 'name' in data.category
        ? (data.category as { name: string }).name
        : null,
      category_slug: data.category && typeof data.category === 'object' && 'slug' in data.category
        ? (data.category as { slug: string }).slug
        : null,
      // 纭繚 specs 鏄璞＄被鍨?
      specs: data.specs && typeof data.specs === 'object' ? data.specs : null
    }

    const normalized = transformProduct(processedData)
    // 鍟嗗搧璇︽儏椤甸渶鐢?products.stock/is_active 绠楀彲鍞姸鎬侊紝涓庨椤典粖鏃ョ壒浠蜂竴鑷?
    normalized.derived_status = getDerivedStatus({
      is_active: processedData.is_active,
      stock: processedData.stock ?? 0,
    })
    return normalized
  } catch (error) {
    console.error('[productLoaderServer] 鍔犺浇鍟嗗搧澶辫触:', error)
    return null
  }
}

/**
 * 浠?mock 鏁版嵁鍔犺浇鍗曚釜浜у搧锛堟湇鍔＄锛?
 * @param id 浜у搧ID锛堝瓧绗︿覆鎴栨暟瀛楋紝濡傛灉鏄瓧绗︿覆浼氬皾璇曡浆鎹负鏁板瓧锛?
 * @returns 瑙勮寖鍖栧悗鐨勪骇鍝佹暟鎹紝濡傛灉涓嶅瓨鍦ㄨ繑鍥?null
 */
export function loadProductFromMockServer(id: string | number): NormalizedProduct | null {
  // Mock 鏁版嵁浣跨敤鏁板瓧 ID锛屽鏋滄槸瀛楃涓插皾璇曡浆鎹?
  const numericId = typeof id === 'string' ? parseInt(id, 10) : id
  if (isNaN(numericId as number)) {
    return null
  }
  
  const mockProduct = getProductById(numericId as number)
  if (!mockProduct) {
    return null
  }
  return normalizeMockProduct(mockProduct)
}

/**
 * 浠?super_deal_products 琛ㄥ姞杞藉晢鍝侊紙鏈嶅姟绔級
 * @param id 浜у搧ID
 * @returns 瑙勮寖鍖栧悗鐨勪骇鍝佹暟鎹紝濡傛灉涓嶅瓨鍦ㄨ繑鍥?null
 */
export async function loadSuperDealProductServer(id: string | number): Promise<NormalizedProduct | null> {
  try {
    const { data, error } = await supabaseServer
      .from('super_deal_products')
      .select(`
        id,
        title,
        subtitle,
        deal_type,
        cover_image,
        gallery,
        original_price,
        deal_price,
        discount_percent,
        stock,
        status,
        description,
        specs
      `)
      .eq('id', id)
      .maybeSingle()

    if (error) {
      console.error('[productLoaderServer] super_deal 鏌ヨ閿欒:', error)
      return null
    }

    if (!data) {
      return null
    }

    // 璁＄畻褰撳墠浠锋牸
    let currentPrice = data.deal_price
    if (!currentPrice && data.discount_percent && data.original_price) {
      currentPrice = data.original_price * (1 - data.discount_percent / 100)
    }
    currentPrice = currentPrice || data.original_price || 0

    // 澶勭悊鍥剧墖
    const mainImage = data.cover_image || '/images/placeholder.png'
    let images: string[] = []
    if (data.gallery && Array.isArray(data.gallery) && data.gallery.length > 0) {
      images = data.gallery as string[]
      if (!images.includes(mainImage)) {
        images = [mainImage, ...images]
      }
    } else {
      images = [mainImage]
    }

    // 鏄犲皠 deal_type 鍒?condition
    const mapDealTypeToCondition = (dealType: string | null): ProductCondition => {
      switch (dealType) {
        case 'used': return 'used'
        case 'like_new': return 'like_new'
        case 'clearance': return 'refurbished'
        default: return 'new'
      }
    }

    const condition = mapDealTypeToCondition(data.deal_type)
    const conditionLabel = {
      'new': 'New',
      'like_new': 'Like New',
      'refurbished': 'Refurbished',
      'used': 'Used'
    }[condition] || 'Unknown'

    const derivedStatus = getDerivedStatus({
      status: data.status || 'OFF_SALE',
      stock: data.stock || 0,
    })

    // 澶勭悊瑙勬牸
    let specs: { [key: string]: string } = {}
    if (data.specs && typeof data.specs === 'object') {
      Object.entries(data.specs as object).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          specs[key] = String(value)
        }
      })
    }
    specs['Condition'] = conditionLabel

    // 澶勭悊鐗规€?
    const features: string[] = []
    if (data.description) {
      const lines = data.description.split(/[\n\r]+/).filter((line: string) => line.trim().length > 0)
      if (lines.length > 1) {
        features.push(...lines.slice(0, 5).map((line: string) => line.trim()))
      }
    }

    return {
      id: data.id,
      name: data.title || 'Unnamed Product',
      subtitle: data.subtitle || undefined,
      brand: 'Super Deal',
      category: 'Super Deal',
      categorySlug: 'deals',
      skuType: 'super_deal',
      image: mainImage,
      images: images,
      originalPrice: data.original_price || 0,
      currentPrice: currentPrice,
      stock: data.stock || 0,
      status: data.status || 'OFF_SALE',
      derived_status: derivedStatus,
      isDeal: true,
      conditionInfo: {
        condition: condition,
        conditionNote: data.deal_type === 'used'
          ? 'Used item, please check description for details'
          : data.deal_type === 'like_new'
            ? 'Like new, only opened for inspection'
            : data.deal_type === 'clearance'
              ? 'Clearance sale, limited quantity'
              : 'New item, limited time offer',
        supportReturn: true,
        warrantyNote: '7-day return policy (subject to terms)',
      },
      description: data.description || 'No description available',
      features: features.length > 0 ? features : ['Special deal', 'Great value'],
      specs: specs,
      relatedProducts: [],
    }
  } catch (error) {
    console.error('[productLoaderServer] 鍔犺浇 super_deal 鍟嗗搧澶辫触:', error)
    return null
  }
}

/**
 * 鏌ヨ鎸囧畾鍟嗗搧鍦ㄥ綋鏃ユ湁鏁堢殑浠婃棩鐗逛环锛堢敤浜庤鎯呴〉瑕嗙洊灞曠ず锛?
 * 鏉′欢锛歩s_active=true, start_at<=now, (end_at IS NULL OR end_at>=now), product_id=id
 */
export async function getActiveDailyDealForProduct(
  productId: string | number
): Promise<ActiveDailyDeal | null> {
  const now = new Date().toISOString()
  const { data: rows, error } = await supabaseServer
    .from('daily_deals')
    .select('original_price, deal_price, discount_percent, saved_amount, end_at')
    .eq('product_id', productId)
    .eq('is_active', true)
    .lte('start_at', now)
    .order('sort_order', { ascending: true })
    .limit(5)

  if (error || !rows?.length) return null

  const nowDate = new Date(now)
  const active = rows.find((r: { end_at?: string | null }) => !r.end_at || new Date(r.end_at) >= nowDate)
  if (!active) return null

  const dealPrice = Number(active.deal_price)
  const originalPrice = Number(active.original_price)
  const savedAmount = Math.max(0, Number(active.saved_amount ?? 0))
  const discountPercent = Number(active.discount_percent ?? 0)

  return {
    original_price: Math.round(originalPrice * 100) / 100,
    deal_price: dealPrice <= 0 ? Math.max(0.01, originalPrice * 0.99) : Math.round(dealPrice * 100) / 100,
    discount_percent: Math.round(discountPercent * 100) / 100,
    saved_amount: Math.round(savedAmount * 100) / 100,
  }
}

/**
 * 鍔犺浇鍗曚釜浜у搧锛屽苟闄勫甫褰撴棩鏈夋晥浠婃棩鐗逛环锛堣嫢鏈夛級
 * 渚涘晢鍝佽鎯呴〉浣跨敤锛氬綋 activeDeal 瀛樺湪鏃讹紝灞曠ず浠?鎶樻墸浠?daily_deals 涓哄噯锛屽簱瀛樹互 products.stock 涓哄噯銆?
 * @param id 浜у搧ID锛堝瓧绗︿覆鎴栨暟瀛楋紝鏀寔 UUID锛?
 * @returns { product, activeDeal }锛岃嫢鍟嗗搧涓嶅瓨鍦ㄥ垯 product 涓?null
 */
export async function loadProductWithActiveDeal(id: string | number): Promise<ProductWithActiveDeal> {
  const dbProduct = await loadProductFromDatabaseServer(id)
  if (dbProduct) {
    const activeDeal = await getActiveDailyDealForProduct(id)
    return { product: dbProduct, activeDeal }
  }

  const dealProduct = await loadSuperDealProductServer(id)
  if (dealProduct) {
    return { product: dealProduct, activeDeal: null }
  }

  const numericId = typeof id === 'string' ? parseInt(id, 10) : id
  if (typeof id === 'string' && isNaN(numericId)) {
    return { product: null, activeDeal: null }
  }

  const mock = loadProductFromMockServer(numericId)
  return { product: mock, activeDeal: null }
}

/**
 * 鍔犺浇鍗曚釜浜у搧锛堜紭鍏堜粠鏁版嵁搴擄紝濡傛灉鏁版嵁搴撴病鏈夊垯浠?mock 鏁版嵁锛?
 * 鍚屾椂鏀寔 products 琛ㄥ拰 super_deal_products 琛?
 * @param id 浜у搧ID锛堝瓧绗︿覆鎴栨暟瀛楋紝鏀寔 UUID锛?
 * @returns 瑙勮寖鍖栧悗鐨勪骇鍝佹暟鎹紝濡傛灉涓嶅瓨鍦ㄨ繑鍥?null
 */
export async function loadProductServer(id: string | number): Promise<NormalizedProduct | null> {
  const { product } = await loadProductWithActiveDeal(id)
  return product ?? null
}

