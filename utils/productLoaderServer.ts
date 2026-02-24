// 服务端产品加载工具函数
// 用于 Next.js 服务端组件中加载产品

import { transformProduct, NormalizedProduct, SupabaseProduct, ProductCondition, ActiveDailyDeal } from '@/types/product'
import { getProductById, type Product as MockProduct } from '@/data/products'
import { normalizeMockProduct } from '@/types/product'
import { supabaseServer } from '@/lib/supabaseServer'
import { getDerivedStatus } from '@/utils/productAvailability'

/** 商品详情页返回：基础商品 + 当日有效今日特价（若有） */
export interface ProductWithActiveDeal {
  product: NormalizedProduct | null
  activeDeal: ActiveDailyDeal | null
}

/**
 * 从数据库加载单个产品（服务端）
 * @param id 产品ID（字符串或数字，支持 UUID）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export async function loadProductFromDatabaseServer(id: string | number): Promise<NormalizedProduct | null> {
  try {
    // 使用与 /api/products 路由一致的查询语法
    // category:categories!category_id 返回单个对象（而不是数组）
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
        gallery,
        specs,
        created_at,
        domain,
        category:categories!category_id (
          id,
          name,
          slug,
          domain
        )
      `)
      .eq('id', id)  // Supabase 会自动处理字符串和数字类型
      .maybeSingle()

    if (error) {
      console.error('[productLoaderServer] 查询错误:', error)
      return null
    }
    
    if (!data) {
      console.log('[productLoaderServer] 未找到商品:', id)
      return null
    }

    // 处理分类：Supabase 使用 category:categories!category_id 语法时
    // 返回的是单个对象 { id, name, slug }，而不是数组
    const processedData: SupabaseProduct = {
      ...data,
      // 如果 category 是对象且有 name，提取分类名称
      category: data.category && typeof data.category === 'object' && 'name' in data.category
        ? (data.category as { name: string }).name
        : null,
      category_slug: data.category && typeof data.category === 'object' && 'slug' in data.category
        ? (data.category as { slug: string }).slug
        : null,
      // 确保 specs 是对象类型
      specs: data.specs && typeof data.specs === 'object' ? data.specs : null
    }

    const normalized = transformProduct(processedData)
    // 商品详情页需用 products.stock/is_active 算可售状态，与首页今日特价一致
    normalized.derived_status = getDerivedStatus({
      is_active: processedData.is_active,
      stock: processedData.stock ?? 0,
    })
    return normalized
  } catch (error) {
    console.error('[productLoaderServer] 加载商品失败:', error)
    return null
  }
}

/**
 * 从 mock 数据加载单个产品（服务端）
 * @param id 产品ID（字符串或数字，如果是字符串会尝试转换为数字）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export function loadProductFromMockServer(id: string | number): NormalizedProduct | null {
  // Mock 数据使用数字 ID，如果是字符串尝试转换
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
 * 从 super_deal_products 表加载商品（服务端）
 * @param id 产品ID
 * @returns 规范化后的产品数据，如果不存在返回 null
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
      console.error('[productLoaderServer] super_deal 查询错误:', error)
      return null
    }

    if (!data) {
      return null
    }

    // 计算当前价格
    let currentPrice = data.deal_price
    if (!currentPrice && data.discount_percent && data.original_price) {
      currentPrice = data.original_price * (1 - data.discount_percent / 100)
    }
    currentPrice = currentPrice || data.original_price || 0

    // 处理图片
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

    // 映射 deal_type 到 condition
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

    // 处理规格
    let specs: { [key: string]: string } = {}
    if (data.specs && typeof data.specs === 'object') {
      Object.entries(data.specs as object).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          specs[key] = String(value)
        }
      })
    }
    specs['Condition'] = conditionLabel

    // 处理特性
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
    console.error('[productLoaderServer] 加载 super_deal 商品失败:', error)
    return null
  }
}

/**
 * 查询指定商品在当日有效的今日特价（用于详情页覆盖展示）
 * 条件：is_active=true, start_at<=now, (end_at IS NULL OR end_at>=now), product_id=id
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
 * 加载单个产品，并附带当日有效今日特价（若有）
 * 供商品详情页使用：当 activeDeal 存在时，展示价/折扣以 daily_deals 为准，库存以 products.stock 为准。
 * @param id 产品ID（字符串或数字，支持 UUID）
 * @returns { product, activeDeal }，若商品不存在则 product 为 null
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
 * 加载单个产品（优先从数据库，如果数据库没有则从 mock 数据）
 * 同时支持 products 表和 super_deal_products 表
 * @param id 产品ID（字符串或数字，支持 UUID）
 * @returns 规范化后的产品数据，如果不存在返回 null
 */
export async function loadProductServer(id: string | number): Promise<NormalizedProduct | null> {
  const { product } = await loadProductWithActiveDeal(id)
  return product ?? null
}
