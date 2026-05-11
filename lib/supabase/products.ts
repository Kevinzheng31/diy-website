// 鍟嗗搧鏁版嵁璁块棶灞?
// 缁熶竴灏佽鎵€鏈変笌 products 琛ㄧ浉鍏崇殑鏁版嵁搴撴搷浣?

import { supabase } from '@/lib/supabaseClient'

// 鍟嗗搧鍩虹鏁版嵁缁撴瀯锛堝搴?Supabase products 琛級
// 娉ㄦ剰锛歱roducts.category 瀛楁宸插垹闄わ紝鍒嗙被淇℃伅閫氳繃 category_id JOIN categories 琛ㄨ幏鍙?
export interface Product {
  id: string
  name: string
  description?: string | null
  category_id: string  // categories 琛ㄧ殑澶栭敭锛圢OT NULL锛?
  brand?: string | null
  price_original?: number | null
  price_current?: number | null
  stock: number
  is_active: boolean  // 缁熶竴涓婁笅绾垮瓧娈?
  status?: 'on_shelf' | 'off_shelf'  // 宸插簾寮冿紝鍏煎鐢?
  image_url?: string | null  // 鍏煎鏃у瓧娈?
  main_image_url?: string | null  // 商品主图 URL
  images?: Array<{ url?: string; alt?: string; sort_order?: number }> | null
  gallery?: string[] | null  // 鍟嗗搧鍥剧墖鐢诲粖锛圝SONB 鏁扮粍锛?
  specs?: Record<string, any> | null
  created_at?: string
  updated_at?: string
  // JOIN categories 琛ㄧ殑鏁版嵁锛堝彲閫夛級
  // category 瀛楁淇濈暀涓哄吋瀹瑰瓧娈碉紙瀛楃涓茬被鍨嬶紝鎬绘槸 "鏈垎绫?锛夛紝鍓嶇搴斾娇鐢?categories?.[0]?.name
  category?: string | {
    id: string
    name: string
    slug?: string
  } | null
  // categories 鏁扮粍锛堝師濮?JOIN 鏁版嵁锛屽墠绔簲浼樺厛浣跨敤姝ゅ瓧娈碉級
  categories?: Array<{
    id: string
    name: string
  }> | null
  [key: string]: any // 鍏佽鍏朵粬瀛楁锛堝悜鍚庡吋瀹癸級
}

// 缁熻淇℃伅鎺ュ彛
export interface ProductStats {
  totalProducts: number
  totalDeals: number
  totalCategories: number
}

/**
 * 鑾峰彇鍟嗗搧鍒楄〃锛堟敮鎸佸垎椤靛拰鎼滅储锛?
 * @param options 鏌ヨ閫夐」
 * @returns 鍟嗗搧鍒楄〃鍜屾€绘暟
 */
export interface GetProductsOptions {
  page?: number // 椤电爜锛屼粠1寮€濮?
  pageSize?: number // 姣忛〉鏁伴噺
  search?: string // 鎼滅储鍏抽敭璇嶏紙鎸夊悕绉版ā绯婃悳绱級
}

export interface GetProductsResult {
  data: Product[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export async function getProducts(options: GetProductsOptions = {}): Promise<GetProductsResult> {
  try {
    const { page = 1, pageSize = 10, search } = options
    
    // 鏋勫缓鏌ヨ锛氬彧鏌ヨ products 琛ㄧ殑鍩虹瀛楁锛屼笉 JOIN categories
    // 鍒嗙被鍚嶇О鐢卞墠绔崟鐙煡璇?categories 琛ㄥ悗鏄犲皠
    let query = supabase
      .from('products')
      .select(`
        id,
        name,
        category_id,
        description,
        price_original,
        price_current,
        stock,
        is_active,
        image_url,
        main_image_url,
        images,
        created_at
      `, { count: 'exact' })
      .order('created_at', { ascending: false })

    // 濡傛灉鏈夊叧閿瘝锛屾坊鍔犳悳绱㈡潯浠?
    if (search && search.trim()) {
      query = query.ilike('name', `%${search.trim()}%`)
    }

    // 鍒嗛〉
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      console.error('鑾峰彇鍟嗗搧鍒楄〃澶辫触:', error)
      console.error('閿欒璇︽儏:', JSON.stringify(error, null, 2))
      throw error
    }

    const total = count || 0
    const totalPages = Math.ceil(total / pageSize)

    // 鐩存帴杩斿洖鏁版嵁锛屼笉杩涜浠讳綍 JOIN 澶勭悊
    // 鍓嶇浼氬崟鐙煡璇?categories 琛ㄥ苟鏋勫缓鏄犲皠
    const normalizedData = (data || []).map((item: any) => {
      const images = Array.isArray(item.images) ? item.images : []
      const firstImageFromImages =
        images.find((img: any) => typeof img?.url === 'string' && img.url.trim().length > 0)?.url || null
      const resolvedImage = item.main_image_url || item.image_url || firstImageFromImages || null

      return {
        ...item,
        main_image_url: resolvedImage,
        image_url: resolvedImage,
      }
    }) as Product[]

    return {
      data: normalizedData,
      total,
      page,
      pageSize,
      totalPages,
    }
  } catch (error: unknown) {
    console.error('getProducts 閿欒:', error)
    // 璁板綍閿欒淇℃伅锛屼絾杩斿洖閿欒鑰屼笉鏄潤榛樿繑鍥炵┖鏁扮粍
    const err = error as { message?: string; code?: string; hint?: string }
    console.error('閿欒娑堟伅:', err.message || '鏈煡閿欒')
    console.error('閿欒浠ｇ爜:', err.code)
    console.error('閿欒鎻愮ず:', err.hint)
    
    // 閲嶆柊鎶涘嚭閿欒锛岃璋冪敤鑰呭鐞?
    throw new Error(`鑾峰彇鍟嗗搧鍒楄〃澶辫触: ${err.message || '鏈煡閿欒'}`)
  }
}

/**
 * 鍒涘缓鏂板晢鍝?
 * @param productData 鍟嗗搧鏁版嵁锛堜笉鍖呭惈 id, created_at, updated_at锛?
 * @returns 鍒涘缓鐨勫晢鍝佸璞?
 */
export interface CreateProductData {
  name: string
  description?: string | null
  category_id: string | null
  price_original?: number | null
  price_current?: number | null
  stock: number
  is_active?: boolean  // 缁熶竴涓婁笅绾垮瓧娈碉紝榛樿 true
  image_url?: string | null
  specs?: Record<string, any> | null
}

export async function createProduct(productData: CreateProductData): Promise<Product> {
  try {
    // 澶勭悊 category_id锛氱┖瀛楃涓茶浆鎹负 null
    // 娉ㄦ剰锛歝ategory_id 鍦ㄦ帴鍙ｄ腑鏄繀濉殑锛坰tring | null锛夛紝鎵€浠ヤ笉搴旇鍑虹幇 undefined
    let categoryId: string | null = productData.category_id
    
    // 濡傛灉 category_id 鏄?undefined锛岃鏄庡墠绔病鏈変紶閫掞紝鎴戜滑搴旇鎶涘嚭閿欒鎴栬缃负 null
    if (categoryId === undefined) {
      console.warn('createProduct: category_id is undefined; defaulting to null')
      // 涓轰簡纭繚鏁版嵁涓€鑷存€э紝鎴戜滑鏄庣‘璁剧疆涓?null锛堟垨鑰呭彲浠ユ姏鍑洪敊璇級
      categoryId = null
    } else if (categoryId !== null && typeof categoryId === 'string') {
      categoryId = categoryId.trim()
      if (categoryId === '') {
        categoryId = null
      }
    }
    
    // 鏋勫缓鎻掑叆鏁版嵁锛屾槑纭寘鍚?category_id
    // 娉ㄦ剰锛歝ategory_id 鏄繀濉殑锛屾墍浠ユ€绘槸鍖呭惈鍦ㄦ彃鍏ユ暟鎹腑锛堝嵆浣挎槸 null锛?
    const insertData: any = {
      name: productData.name,
      description: productData.description || null,
      category_id: categoryId,
      price_original: productData.price_original || null,
      price_current: productData.price_current || null,
      stock: productData.stock,
      is_active: productData.is_active !== false,
      image_url: productData.image_url || null,
      specs: productData.specs || null,
    }
    
    console.log('鍒涘缓鍟嗗搧锛屾彃鍏ユ暟鎹?', JSON.stringify(insertData, null, 2))
    console.log('category_id 鍊?', categoryId, '绫诲瀷:', typeof categoryId)
    console.log('insertData 涓槸鍚﹀寘鍚?category_id:', 'category_id' in insertData)
    
    // 鍏堟彃鍏ユ暟鎹?
    const { data: insertedData, error: insertError } = await supabase
      .from('products')
      .insert([insertData])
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
        image_url,
        main_image_url,
        images,
        gallery,
        specs,
        created_at
      `)
      .single()

    if (insertError) {
      console.error('鍒涘缓鍟嗗搧澶辫触:', insertError)
      console.error('閿欒璇︽儏:', JSON.stringify(insertError, null, 2))
      throw insertError
    }

    console.log('鍟嗗搧鎻掑叆鎴愬姛锛屾彃鍏ョ殑鏁版嵁:', JSON.stringify(insertedData, null, 2))

    const { data: fullData, error: queryError } = await supabase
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
        image_url,
        main_image_url,
        images,
        gallery,
        specs,
        created_at,
        categories: categories!products_category_id_fkey (
          id,
          name
        )
      `)
      .eq('id', insertedData.id)
      .maybeSingle()

    if (queryError) {
      console.error('鏌ヨ鏂板垱寤虹殑鍟嗗搧澶辫触:', queryError)
      // 鍗充娇鏌ヨ澶辫触锛屼篃杩斿洖鎻掑叆鐨勬暟鎹?
      return insertedData
    }

    // 澶勭悊 JOIN 鏁版嵁锛氫繚鐣?categories 鏁扮粍锛屽悓鏃惰缃?category 涓哄吋瀹瑰瓧娈?
    if (fullData) {
      const result = {
        ...fullData,
        category: 'Uncategorized', // 鍏煎瀛楁锛屾€绘槸 "鏈垎绫?锛屽墠绔簲浣跨敤 categories?.[0]?.name
        // categories 鏁扮粍淇濈暀鍘熷鏁版嵁
      }
      console.log('鍟嗗搧鍒涘缓鎴愬姛锛岃繑鍥炲畬鏁存暟鎹?', JSON.stringify(result, null, 2))
      return result
    }

    console.log('鍟嗗搧鍒涘缓鎴愬姛锛岃繑鍥炴暟鎹?', JSON.stringify(insertedData, null, 2))
    return insertedData
  } catch (error) {
    console.error('createProduct 閿欒:', error)
    throw error
  }
}

/**
 * 鏍规嵁 ID 鑾峰彇鍗曚釜鍟嗗搧
 * @param id 鍟嗗搧 ID
 * @returns 鍟嗗搧瀵硅薄锛屽鏋滀笉瀛樺湪杩斿洖 null
 */
export async function getProductById(id: string): Promise<Product | null> {
  try {
    console.log('鍔犺浇鍟嗗搧', id)
    // JOIN categories 琛ㄨ幏鍙栧垎绫讳俊鎭?
    // 浣跨敤 inner join 鍩轰簬 category_id 澶栭敭鍏崇郴
    const { data, error } = await supabase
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
        image_url,
        main_image_url,
        images,
        gallery,
        specs,
        created_at,
        categories: categories!products_category_id_fkey (
          id,
          name
        )
      `)
      .eq('id', id)
      .maybeSingle()

    if (error) {
      console.error('鑾峰彇鍟嗗搧澶辫触:', error)
      throw error
    }

    // 澶勭悊 JOIN 鏁版嵁锛氫繚鐣?categories 鏁扮粍锛屽悓鏃惰缃?category 涓哄吋瀹瑰瓧娈?
    if (data) {
      const images = Array.isArray((data as any).images) ? (data as any).images : []
      const firstImageFromImages =
        images.find((img: any) => typeof img?.url === 'string' && img.url.trim().length > 0)?.url || null
      const resolvedImage = (data as any).main_image_url || data.image_url || firstImageFromImages || null

      return {
        ...data,
        main_image_url: resolvedImage,
        image_url: resolvedImage,
        category: 'Uncategorized', // 鍏煎瀛楁锛屾€绘槸 "鏈垎绫?锛屽墠绔簲浣跨敤 categories?.[0]?.name
        // categories 鏁扮粍淇濈暀鍘熷鏁版嵁
      }
    }

    return data
  } catch (error) {
    console.error('getProductById 閿欒:', error)
    throw error
  }
}

/**
 * 鏇存柊鍟嗗搧
 * @param id 鍟嗗搧 ID
 * @param productData 瑕佹洿鏂扮殑鍟嗗搧鏁版嵁
 * @returns 鏇存柊鍚庣殑鍟嗗搧瀵硅薄
 */
export interface UpdateProductData {
  name?: string
  description?: string | null
  category_id: string | null  // categories 琛ㄧ殑澶栭敭锛圲UID锛夛紝鍏佽涓?null
  brand?: string | null
  price_original?: number | null
  price_current?: number | null
  stock?: number
  is_active?: boolean  // 缁熶竴涓婁笅绾垮瓧娈?
  status?: 'on_shelf' | 'off_shelf'  // 宸插簾寮冿紝鍏煎鐢?
  image_url?: string | null
  main_image_url?: string | null  // 商品主图 URL
  images?: Array<{ url?: string; alt?: string; sort_order?: number }> | null
  gallery?: string[] | null
  specs?: Record<string, any> | null
}

export async function updateProduct(id: string, productData: UpdateProductData): Promise<Product> {
  try {
    // 澶勭悊 category_id锛氱┖瀛楃涓茶浆鎹负 null
    // 娉ㄦ剰锛歝ategory_id 鍦ㄦ帴鍙ｄ腑鏄繀濉殑锛坰tring | null锛夛紝鎵€浠ヤ笉搴旇鍑虹幇 undefined
    // 浣嗕负浜嗗畨鍏ㄨ捣瑙侊紝鎴戜滑浠嶇劧澶勭悊 undefined 鐨勬儏鍐?
    let categoryId: string | null = productData.category_id
    
    // 濡傛灉 category_id 鏄?undefined锛岃鏄庡墠绔病鏈変紶閫掞紝鎴戜滑搴旇淇濇寔鏁版嵁搴撲腑鐨勫€间笉鍙?
    // 浣嗘牴鎹帴鍙ｅ畾涔夛紝category_id 鏄繀濉殑锛屾墍浠ョ悊璁轰笂涓嶅簲璇ュ嚭鐜?undefined
    if (categoryId === undefined) {
      console.warn('updateProduct: category_id is undefined; defaulting to null')
      // 涓轰簡纭繚鏁版嵁涓€鑷存€э紝鎴戜滑鏄庣‘璁剧疆涓?null锛堟垨鑰呭彲浠ユ姏鍑洪敊璇級
      categoryId = null
    } else if (categoryId !== null && typeof categoryId === 'string') {
      categoryId = categoryId.trim()
      if (categoryId === '') {
        categoryId = null
      }
    }
    
    // 鏋勫缓鏇存柊鏁版嵁锛屾槑纭寘鍚?category_id
    // 娉ㄦ剰锛歝ategory_id 鏄繀濉殑锛屾墍浠ユ€绘槸鍖呭惈鍦ㄦ洿鏂版暟鎹腑
    const updateData: any = {}
    
    // 鍙寘鍚湁鍊肩殑瀛楁
    if (productData.name !== undefined) updateData.name = productData.name
    if (productData.description !== undefined) updateData.description = productData.description || null
    // category_id 鏄繀濉殑锛屾墍浠ユ€绘槸鍖呭惈鍦ㄦ洿鏂版暟鎹腑锛堝嵆浣挎槸 null锛?
    updateData.category_id = categoryId // 鏄庣‘鍖呭惈 category_id锛圲UID 鎴?null锛?
    if (productData.brand !== undefined) updateData.brand = productData.brand || null
    if (productData.price_original !== undefined) updateData.price_original = productData.price_original || null
    if (productData.price_current !== undefined) updateData.price_current = productData.price_current || null
    if (productData.stock !== undefined) updateData.stock = productData.stock
    if (productData.is_active !== undefined) updateData.is_active = productData.is_active
    if (productData.image_url !== undefined) updateData.image_url = productData.image_url || null
    if (productData.specs !== undefined) updateData.specs = productData.specs || null
    
    console.log('鏇存柊鍟嗗搧锛孖D:', id, '鏇存柊鏁版嵁:', JSON.stringify(updateData, null, 2))
    console.log('category_id 鍊?', categoryId, '绫诲瀷:', typeof categoryId)
    console.log('updateData 涓槸鍚﹀寘鍚?category_id:', 'category_id' in updateData)
    
    const { data: updatedData, error: updateError } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', id)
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
        image_url,
        main_image_url,
        images,
        gallery,
        specs,
        created_at
      `)
      .single()

    if (updateError) {
      console.error('鏇存柊澶辫触', updateError)
      console.error('閿欒璇︽儏:', JSON.stringify(updateError, null, 2))
      throw updateError
    }

    console.log('鍟嗗搧鏇存柊鎴愬姛锛屾洿鏂扮殑鏁版嵁:', JSON.stringify(updatedData, null, 2))

    const { data: fullData, error: queryError } = await supabase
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
        image_url,
        main_image_url,
        images,
        gallery,
        specs,
        created_at,
        categories: categories!products_category_id_fkey (
          id,
          name
        )
      `)
      .eq('id', id)
      .maybeSingle()

    if (queryError) {
      console.error('鏌ヨ鏇存柊鍚庣殑鍟嗗搧澶辫触:', queryError)
      // 鍗充娇鏌ヨ澶辫触锛屼篃杩斿洖鏇存柊鐨勬暟鎹?
      return updatedData
    }

    // 澶勭悊 JOIN 鏁版嵁锛氫繚鐣?categories 鏁扮粍锛屽悓鏃惰缃?category 涓哄吋瀹瑰瓧娈?
    if (fullData) {
      const result = {
        ...fullData,
        category: 'Uncategorized', // 鍏煎瀛楁锛屾€绘槸 "鏈垎绫?锛屽墠绔簲浣跨敤 categories?.[0]?.name
        // categories 鏁扮粍淇濈暀鍘熷鏁版嵁
      }
      console.log('鍟嗗搧鏇存柊鎴愬姛锛岃繑鍥炲畬鏁存暟鎹?', JSON.stringify(result, null, 2))
      return result
    }

    console.log('鍟嗗搧鏇存柊鎴愬姛锛岃繑鍥炴暟鎹?', JSON.stringify(updatedData, null, 2))
    return updatedData
  } catch (error) {
    console.error('updateProduct 閿欒:', error)
    throw error
  }
}

/**
 * 鍒犻櫎鍟嗗搧
 * @param id 鍟嗗搧 ID
 * @returns Promise<void>
 */
export async function deleteProduct(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('鍒犻櫎鍟嗗搧澶辫触:', error)
      throw error
    }
  } catch (error) {
    console.error('deleteProduct 閿欒:', error)
    throw error
  }
}

/**
 * 鑾峰彇鍟嗗搧缁熻淇℃伅
 * @returns 缁熻淇℃伅瀵硅薄
 */
export async function getProductStats(): Promise<ProductStats> {
  let totalProducts = 0
  let totalDeals = 0
  let totalCategories = 0

  // 1. 鏌ヨ鍟嗗搧鎬绘暟
  try {
    const { count, error } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })

    if (error) {
      console.error('鑾峰彇鍟嗗搧鎬绘暟澶辫触:', error)
    } else {
      totalProducts = count || 0
    }
  } catch (error) {
    console.error('鏌ヨ鍟嗗搧鎬绘暟閿欒:', error)
  }

  // 2. 鏌ヨ鐗规儬鍟嗗搧鏁伴噺锛坧rice_original > price_current锛?
  // 娉ㄦ剰锛歩s_deal 瀛楁鍦ㄦ暟鎹簱涓笉瀛樺湪锛屽凡鍒犻櫎
  // 娉ㄦ剰锛歋upabase 涓嶆敮鎸佸湪 where 鏉′欢涓洿鎺ユ瘮杈冧袱涓瓧娈碉紝闇€瑕佽幏鍙栨暟鎹悗杩囨护
  // 杩欓噷浣跨敤 head: true 鍜?count 鏃犳硶瀹炵幇锛屾墍浠ラ渶瑕佽幏鍙栨暟鎹悗杩囨护
  try {
    const { data: products, error } = await supabase
      .from('products')
      .select('price_original, price_current', { count: 'exact', head: false })

    if (error) {
      console.error('鑾峰彇鐗规儬鍟嗗搧鏁伴噺澶辫触:', error)
    } else if (products) {
      // 缁熻鐗规儬鍟嗗搧锛歱rice_original > price_current锛堜粎閫氳繃浠锋牸鍒ゆ柇锛屼笉鍐嶄娇鐢?is_deal锛?
      totalDeals = products.filter(
        (p) => 
          p.price_original != null && p.price_current != null && p.price_original > p.price_current
      ).length
    }
  } catch (error) {
    console.error('鏌ヨ鐗规儬鍟嗗搧鏁伴噺閿欒:', error)
  }

  // 3. 鏌ヨ鍒嗙被鏁伴噺锛堜粠 categories 琛ㄧ粺璁★級
  try {
    const { count, error } = await supabase
      .from('categories')
      .select('*', { count: 'exact', head: true })

    if (error) {
      console.error('鑾峰彇鍒嗙被鏁伴噺澶辫触:', error)
      // 濡傛灉 categories 琛ㄤ笉瀛樺湪鎴栨煡璇㈠け璐ワ紝totalCategories 淇濇寔涓?0
    } else {
      totalCategories = count || 0
    }
  } catch (error) {
    console.error('鏌ヨ鍒嗙被鏁伴噺閿欒:', error)
  }

  return {
    totalProducts,
    totalDeals,
    totalCategories,
  }
}


