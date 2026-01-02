// 商品数据访问层
// 统一封装所有与 products 表相关的数据库操作

import { supabase } from '@/lib/supabaseClient'

// 商品基础数据结构（对应 Supabase products 表）
// 注意：products.category 字段已删除，分类信息通过 category_id JOIN categories 表获取
export interface Product {
  id: string
  name: string
  description?: string | null
  category_id: string  // categories 表的外键（NOT NULL）
  brand?: string | null
  price_original?: number | null
  price_current?: number | null
  stock: number
  status: 'active' | 'hidden' | 'disabled'
  image_url?: string | null
  specs?: Record<string, any> | null
  created_at?: string
  updated_at?: string
  // JOIN categories 表的数据（可选）
  category?: {
    id: string
    name: string
    slug?: string
  }
  [key: string]: any // 允许其他字段（向后兼容）
}

// 统计信息接口
export interface ProductStats {
  totalProducts: number
  totalDeals: number
  totalCategories: number
}

/**
 * 获取商品列表（支持分页和搜索）
 * @param options 查询选项
 * @returns 商品列表和总数
 */
export interface GetProductsOptions {
  page?: number // 页码，从1开始
  pageSize?: number // 每页数量
  search?: string // 搜索关键词（按名称模糊搜索）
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
    
    // 构建查询：JOIN categories 表获取分类信息
    // 注意：products.category 字段已删除，只使用 category_id
    // 使用 left join（categories!fk_products_category）以便包含没有分类的商品
    let query = supabase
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
        status,
        image_url,
        specs,
        created_at,
        categories: categories!fk_products_category (
          id,
          name
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })

    // 如果有关键词，添加搜索条件
    if (search && search.trim()) {
      query = query.ilike('name', `%${search.trim()}%`)
    }

    // 分页
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      console.error('获取商品列表失败:', error)
      console.error('错误详情:', JSON.stringify(error, null, 2))
      throw error
    }

    const total = count || 0
    const totalPages = Math.ceil(total / pageSize)

    // 处理 JOIN 数据：将 categories 数组转换为单个 category 对象
    // 注意：使用 left join 时，categories 可能是空数组或 null
    const processedData = (data || []).map((product: any) => {
      // 检查 categories 数组是否存在且有数据
      if (product.categories && Array.isArray(product.categories) && product.categories.length > 0) {
        return {
          ...product,
          category: product.categories[0], // 转换为单个对象 { id, name }
        }
      }
      // 如果没有分类信息（category_id 为 null 或 JOIN 失败），设置默认值
      return {
        ...product,
        category: null, // 设置为 null，前端会显示 "未分类"
      }
    })

    return {
      data: processedData || [],
      total,
      page,
      pageSize,
      totalPages,
    }
  } catch (error: unknown) {
    console.error('getProducts 错误:', error)
    // 记录错误信息，但返回错误而不是静默返回空数组
    const err = error as { message?: string; code?: string; hint?: string }
    console.error('错误消息:', err.message || '未知错误')
    console.error('错误代码:', err.code)
    console.error('错误提示:', err.hint)
    
    // 重新抛出错误，让调用者处理
    throw new Error(`获取商品列表失败: ${err.message || '未知错误'}`)
  }
}

/**
 * 创建新商品
 * @param productData 商品数据（不包含 id, created_at, updated_at）
 * @returns 创建的商品对象
 */
export interface CreateProductData {
  name: string
  description?: string | null
  category_id: string | null  // categories 表的外键（UUID），允许为 null
  price_original?: number | null
  price_current?: number | null
  stock: number
  status: 'active' | 'hidden'
  image_url?: string | null
  specs?: Record<string, any> | null
}

export async function createProduct(productData: CreateProductData): Promise<Product> {
  try {
    // 处理 category_id：空字符串转换为 null
    // 注意：category_id 在接口中是必填的（string | null），所以不应该出现 undefined
    let categoryId: string | null = productData.category_id
    
    // 如果 category_id 是 undefined，说明前端没有传递，我们应该抛出错误或设置为 null
    if (categoryId === undefined) {
      console.warn('⚠️ createProduct: category_id 是 undefined，这不应该发生。接口要求 category_id 是必填的。')
      // 为了确保数据一致性，我们明确设置为 null（或者可以抛出错误）
      categoryId = null
    } else if (categoryId !== null && typeof categoryId === 'string') {
      categoryId = categoryId.trim()
      if (categoryId === '') {
        categoryId = null
      }
    }
    
    // 构建插入数据，明确包含 category_id
    // 注意：category_id 是必填的，所以总是包含在插入数据中（即使是 null）
    const insertData: any = {
      name: productData.name,
      description: productData.description || null,
      category_id: categoryId, // 明确包含 category_id（UUID 或 null）
      price_original: productData.price_original || null,
      price_current: productData.price_current || null,
      stock: productData.stock,
      status: productData.status,
      image_url: productData.image_url || null,
      specs: productData.specs || null,
    }
    
    console.log('创建商品，插入数据:', JSON.stringify(insertData, null, 2))
    console.log('category_id 值:', categoryId, '类型:', typeof categoryId)
    console.log('insertData 中是否包含 category_id:', 'category_id' in insertData)
    
    // 先插入数据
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
        status,
        image_url,
        specs,
        created_at
      `)
      .single()

    if (insertError) {
      console.error('创建商品失败:', insertError)
      console.error('错误详情:', JSON.stringify(insertError, null, 2))
      throw insertError
    }

    console.log('商品插入成功，插入的数据:', JSON.stringify(insertedData, null, 2))

    // 重新查询以获取 JOIN categories 的数据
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
        status,
        image_url,
        specs,
        created_at,
        categories: categories!fk_products_category (
          id,
          name
        )
      `)
      .eq('id', insertedData.id)
      .maybeSingle()

    if (queryError) {
      console.error('查询新创建的商品失败:', queryError)
      // 即使查询失败，也返回插入的数据
      return insertedData
    }

    // 处理 JOIN 数据：将 categories 数组转换为单个 category 对象
    if (fullData && fullData.categories && Array.isArray(fullData.categories) && fullData.categories.length > 0) {
      const result = {
        ...fullData,
        category: fullData.categories[0],
      }
      console.log('商品创建成功，返回完整数据:', JSON.stringify(result, null, 2))
      return result
    }

    console.log('商品创建成功，返回数据:', JSON.stringify(insertedData, null, 2))
    return insertedData
  } catch (error) {
    console.error('createProduct 错误:', error)
    throw error
  }
}

/**
 * 根据 ID 获取单个商品
 * @param id 商品 ID
 * @returns 商品对象，如果不存在返回 null
 */
export async function getProductById(id: string): Promise<Product | null> {
  try {
    console.log('加载商品', id)
    // JOIN categories 表获取分类信息
    // 使用 inner join 基于 category_id 外键关系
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
        status,
        image_url,
        specs,
        created_at,
        categories: categories!fk_products_category (
          id,
          name
        )
      `)
      .eq('id', id)
      .maybeSingle()

    if (error) {
      console.error('获取商品失败:', error)
      throw error
    }

    // 处理 JOIN 数据：将 categories 数组转换为单个 category 对象
    if (data && data.categories && Array.isArray(data.categories) && data.categories.length > 0) {
      return {
        ...data,
        category: data.categories[0],
      }
    }

    return data
  } catch (error) {
    console.error('getProductById 错误:', error)
    throw error
  }
}

/**
 * 更新商品
 * @param id 商品 ID
 * @param productData 要更新的商品数据
 * @returns 更新后的商品对象
 */
export interface UpdateProductData {
  name?: string
  description?: string | null
  category_id: string | null  // categories 表的外键（UUID），允许为 null
  brand?: string | null
  price_original?: number | null
  price_current?: number | null
  stock?: number
  status?: 'active' | 'hidden' | 'disabled'
  image_url?: string | null
  specs?: Record<string, any> | null
}

export async function updateProduct(id: string, productData: UpdateProductData): Promise<Product> {
  try {
    // 处理 category_id：空字符串转换为 null
    // 注意：category_id 在接口中是必填的（string | null），所以不应该出现 undefined
    // 但为了安全起见，我们仍然处理 undefined 的情况
    let categoryId: string | null = productData.category_id
    
    // 如果 category_id 是 undefined，说明前端没有传递，我们应该保持数据库中的值不变
    // 但根据接口定义，category_id 是必填的，所以理论上不应该出现 undefined
    if (categoryId === undefined) {
      console.warn('⚠️ updateProduct: category_id 是 undefined，这不应该发生。接口要求 category_id 是必填的。')
      // 为了确保数据一致性，我们明确设置为 null（或者可以抛出错误）
      categoryId = null
    } else if (categoryId !== null && typeof categoryId === 'string') {
      categoryId = categoryId.trim()
      if (categoryId === '') {
        categoryId = null
      }
    }
    
    // 构建更新数据，明确包含 category_id
    // 注意：category_id 是必填的，所以总是包含在更新数据中
    const updateData: any = {}
    
    // 只包含有值的字段
    if (productData.name !== undefined) updateData.name = productData.name
    if (productData.description !== undefined) updateData.description = productData.description || null
    // category_id 是必填的，所以总是包含在更新数据中（即使是 null）
    updateData.category_id = categoryId // 明确包含 category_id（UUID 或 null）
    if (productData.brand !== undefined) updateData.brand = productData.brand || null
    if (productData.price_original !== undefined) updateData.price_original = productData.price_original || null
    if (productData.price_current !== undefined) updateData.price_current = productData.price_current || null
    if (productData.stock !== undefined) updateData.stock = productData.stock
    if (productData.status !== undefined) updateData.status = productData.status
    if (productData.image_url !== undefined) updateData.image_url = productData.image_url || null
    if (productData.specs !== undefined) updateData.specs = productData.specs || null
    
    console.log('更新商品，ID:', id, '更新数据:', JSON.stringify(updateData, null, 2))
    console.log('category_id 值:', categoryId, '类型:', typeof categoryId)
    console.log('updateData 中是否包含 category_id:', 'category_id' in updateData)
    
    // 先更新数据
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
        status,
        image_url,
        specs,
        created_at
      `)
      .single()

    if (updateError) {
      console.error('更新失败', updateError)
      console.error('错误详情:', JSON.stringify(updateError, null, 2))
      throw updateError
    }

    console.log('商品更新成功，更新的数据:', JSON.stringify(updatedData, null, 2))

    // 重新查询以获取 JOIN categories 的数据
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
        status,
        image_url,
        specs,
        created_at,
        categories: categories!fk_products_category (
          id,
          name
        )
      `)
      .eq('id', id)
      .maybeSingle()

    if (queryError) {
      console.error('查询更新后的商品失败:', queryError)
      // 即使查询失败，也返回更新的数据
      return updatedData
    }

    // 处理 JOIN 数据：将 categories 数组转换为单个 category 对象
    if (fullData && fullData.categories && Array.isArray(fullData.categories) && fullData.categories.length > 0) {
      const result = {
        ...fullData,
        category: fullData.categories[0],
      }
      console.log('商品更新成功，返回完整数据:', JSON.stringify(result, null, 2))
      return result
    }

    console.log('商品更新成功，返回数据:', JSON.stringify(updatedData, null, 2))
    return updatedData
  } catch (error) {
    console.error('updateProduct 错误:', error)
    throw error
  }
}

/**
 * 删除商品
 * @param id 商品 ID
 * @returns Promise<void>
 */
export async function deleteProduct(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('删除商品失败:', error)
      throw error
    }
  } catch (error) {
    console.error('deleteProduct 错误:', error)
    throw error
  }
}

/**
 * 获取商品统计信息
 * @returns 统计信息对象
 */
export async function getProductStats(): Promise<ProductStats> {
  let totalProducts = 0
  let totalDeals = 0
  let totalCategories = 0

  // 1. 查询商品总数
  try {
    const { count, error } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })

    if (error) {
      console.error('获取商品总数失败:', error)
    } else {
      totalProducts = count || 0
    }
  } catch (error) {
    console.error('查询商品总数错误:', error)
  }

  // 2. 查询特惠商品数量（price_original > price_current）
  // 注意：is_deal 字段在数据库中不存在，已删除
  // 注意：Supabase 不支持在 where 条件中直接比较两个字段，需要获取数据后过滤
  // 这里使用 head: true 和 count 无法实现，所以需要获取数据后过滤
  try {
    const { data: products, error } = await supabase
      .from('products')
      .select('price_original, price_current', { count: 'exact', head: false })

    if (error) {
      console.error('获取特惠商品数量失败:', error)
    } else if (products) {
      // 统计特惠商品：price_original > price_current（仅通过价格判断，不再使用 is_deal）
      totalDeals = products.filter(
        (p) => 
          p.price_original != null && p.price_current != null && p.price_original > p.price_current
      ).length
    }
  } catch (error) {
    console.error('查询特惠商品数量错误:', error)
  }

  // 3. 查询分类数量（从 categories 表统计）
  try {
    const { count, error } = await supabase
      .from('categories')
      .select('*', { count: 'exact', head: true })

    if (error) {
      console.error('获取分类数量失败:', error)
      // 如果 categories 表不存在或查询失败，totalCategories 保持为 0
    } else {
      totalCategories = count || 0
    }
  } catch (error) {
    console.error('查询分类数量错误:', error)
  }

  return {
    totalProducts,
    totalDeals,
    totalCategories,
  }
}


