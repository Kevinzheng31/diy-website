// 商品数据访问层
// 统一封装所有与 products 表相关的数据库操作

import { supabase } from '@/lib/supabaseClient'

// 商品基础数据结构（对应 Supabase products 表）
export interface Product {
  id: string
  name: string
  category: string
  price: number
  stock: number
  is_deal: boolean
  created_at?: string
  updated_at?: string
  [key: string]: any // 允许其他字段
}

// 统计信息接口
export interface ProductStats {
  totalProducts: number
  totalDeals: number
  totalCategories: number
}

/**
 * 获取所有商品
 * @returns 商品列表
 */
export async function getProducts(): Promise<Product[]> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('获取商品列表失败:', error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error('getProducts 错误:', error)
    return []
  }
}

/**
 * 获取商品统计信息
 * @returns 统计信息对象
 */
export async function getProductStats(): Promise<ProductStats> {
  try {
    // 获取所有商品
    const { data: products, error } = await supabase
      .from('products')
      .select('id, category, is_deal')

    if (error) {
      console.error('获取商品统计失败:', error)
      throw error
    }

    if (!products || products.length === 0) {
      return {
        totalProducts: 0,
        totalDeals: 0,
        totalCategories: 0,
      }
    }

    // 计算统计信息
    const totalProducts = products.length
    const totalDeals = products.filter((p) => p.is_deal === true).length
    
    // 去重统计分类
    const uniqueCategories = new Set(
      products
        .map((p) => p.category)
        .filter((cat) => cat != null && cat !== '')
    )
    const totalCategories = uniqueCategories.size

    return {
      totalProducts,
      totalDeals,
      totalCategories,
    }
  } catch (error) {
    console.error('getProductStats 错误:', error)
    return {
      totalProducts: 0,
      totalDeals: 0,
      totalCategories: 0,
    }
  }
}

