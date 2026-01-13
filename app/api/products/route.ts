// API 路由：从 Supabase 读取 products 表数据
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { getDerivedStatus } from '@/utils/productAvailability'

/**
 * GET /api/products
 * 从 Supabase 的 products 表中读取产品数据，支持按分类筛选
 * 
 * 查询参数：
 * - category: 分类 slug（可选），如果提供则只返回该分类下的商品
 * 
 * 返回格式：{ data, error }
 * 
 * 数据格式：
 * - 通过 category_id JOIN categories 表获取分类信息（name, slug）
 * - 返回数据中包含 category 字段（值为 categories.name），用于前端显示
 */
export async function GET(request: NextRequest) {
  try {
    // 获取查询参数
    const searchParams = request.nextUrl.searchParams
    const categorySlug = searchParams.get('category')

    console.log('🔍 查询商品列表，分类筛选:', categorySlug || '全部')

    // 构建查询：使用 LEFT JOIN categories 表获取分类信息
    // 注意：products.category 字段已删除，只使用 category_id
    // 使用 category:categories!category_id 语法，返回单个对象而不是数组
    // P0修复：只返回上架商品（status = 'on_shelf'），库存由前端控制是否可购买
    let query = supabaseServer
      .from('products')
      .select(`
        *,
        category:categories!category_id (
          id,
          name,
          slug
        )
      `)
      .neq('status', 'OFF_SALE')  // 只返回非下架商品（ON_SALE, SOLD_OUT, SCHEDULED）
      .order('created_at', { ascending: false })

    // 如果指定了分类 slug，先查询 categories 表找到对应的 category
    let categoryFilterId: string | null = null
    let categoryFilterName: string | null = null
    
    if (categorySlug) {
      console.log('📂 按分类筛选，slug:', categorySlug)
      
      // 先查询 categories 表，找到匹配的 category
      // 尝试通过 slug 查找
      const { data: categoryData } = await supabaseServer
        .from('categories')
        .select('id, name, slug')
        .eq('slug', categorySlug)
        .maybeSingle()

      if (categoryData) {
        categoryFilterId = categoryData.id
        categoryFilterName = categoryData.name
        console.log('✅ 找到分类:', categoryData.name, 'ID:', categoryData.id)
      } else {
        // 如果通过 slug 没找到，尝试通过 name 查找（兼容 categoryMapping 的 dataSourceName）
        // 将 slug 转换为可能的 name（首字母大写）
        const possibleName = categorySlug.charAt(0).toUpperCase() + categorySlug.slice(1)
        const { data: categoryByName } = await supabaseServer
          .from('categories')
          .select('id, name, slug')
          .ilike('name', possibleName)
          .maybeSingle()

        if (categoryByName) {
          categoryFilterId = categoryByName.id
          categoryFilterName = categoryByName.name
          console.log('✅ 通过 name 找到分类:', categoryByName.name, 'ID:', categoryByName.id)
        } else {
          console.warn('⚠️ 未找到匹配的分类，slug:', categorySlug)
        }
      }

      // 如果找到了 category，使用 category_id 筛选
      if (categoryFilterId) {
        query = query.eq('category_id', categoryFilterId)
      }
    }

    // 执行查询
    const { data, error } = await query

    // 如果查询出错，返回错误信息
    if (error) {
      console.error('❌ Supabase 查询错误:', error)
      console.error('❌ 错误详情:', JSON.stringify(error, null, 2))
      return NextResponse.json(
        { 
          data: null,
          error: {
            message: error.message,
            hint: error.hint || '请检查 Supabase 表是否存在，以及 RLS 策略是否正确配置'
          }
        },
        { status: 500 }
      )
    }

    // 🔍 调试：打印原始查询结果（前3条）
    console.log('📥 原始查询结果（前3条）:', JSON.stringify((data || []).slice(0, 3), null, 2))
    if (data && data.length > 0) {
      console.log('🔍 第一条商品的 category 字段类型:', typeof data[0].category)
      console.log('🔍 第一条商品的 category 值:', JSON.stringify(data[0].category, null, 2))
      console.log('🔍 第一条商品的 category_id:', data[0].category_id)
    }

    // 处理数据：统一分类字段和图片字段
    // 注意：products.category 字段已删除，所有分类信息从 categories 表 JOIN 获取
    // 使用 category:categories!category_id 语法后，category 是单个对象（不是数组）
    const processedData = (data || []).map((product: any) => {
      // 处理图片：优先使用 main_image_url，否则使用 image_url（兼容旧数据）
      const imageUrl = product.main_image_url || product.image_url || null
      
      // 处理画廊：确保 gallery 是数组格式
      let gallery: string[] = []
      if (product.gallery) {
        if (Array.isArray(product.gallery)) {
          gallery = product.gallery
        } else if (typeof product.gallery === 'string') {
          try {
            gallery = JSON.parse(product.gallery)
          } catch {
            gallery = []
          }
        }
      }
      
      // 计算derived_status（统一状态模型）
      const derivedStatus = getDerivedStatus({
        status: product.status,
        stock: product.stock,
        scheduled_at: product.scheduled_at || null
      })
      
      // 如果有关联的 category 对象，使用 category 的信息
      if (product.category && typeof product.category === 'object' && product.category.name) {
        return {
          ...product,
          category: product.category.name, // 使用 category.name（用于前端显示）
          category_slug: product.category.slug, // 添加 category_slug 字段
          category_id: product.category.id || product.category_id,
          main_image_url: imageUrl, // 统一图片字段
          image_url: imageUrl, // 兼容旧字段
          gallery: gallery, // 画廊数组
          derived_status: derivedStatus, // P0修复：添加语义化状态
        }
      } 
      // 如果没有分类信息（category_id 存在但 JOIN 失败，或 category_id 为 null）
      else {
        console.warn('⚠️ 商品缺少分类信息:', product.id, 'category_id:', product.category_id, 'category:', product.category)
        return {
          ...product,
          category: '未分类', // 默认值
          category_slug: null,
          category_id: product.category_id || null,
          main_image_url: imageUrl, // 统一图片字段
          image_url: imageUrl, // 兼容旧字段
          gallery: gallery, // 画廊数组
          derived_status: derivedStatus, // P0修复：添加语义化状态
        }
      }
    })

    // 打印验证 category 不为 null 的统计信息
    const withCategory = processedData.filter(p => p.category && p.category !== '未分类')
    const withoutCategory = processedData.filter(p => !p.category || p.category === '未分类')
    console.log('✅ 查询成功，商品数量:', processedData.length)
    console.log('📊 分类统计 - 有分类:', withCategory.length, '未分类:', withoutCategory.length)
    if (processedData.length > 0) {
      console.log('📋 前3个商品的分类信息:', processedData.slice(0, 3).map(p => ({
        id: p.id,
        name: p.name,
        category_id: p.category_id,
        category: p.category
      })))
    }

    // 🔍 调试：打印完整处理后的数据（前2条）
    console.log('📤 处理后的数据（前2条）:', JSON.stringify(processedData.slice(0, 2), null, 2))

    // 返回成功响应
    const response = {
      data: processedData,
      error: null
    }
    
    // 🔍 调试：打印完整响应 JSON（仅用于调试，生产环境可以移除）
    console.log('📦 完整响应 JSON (前2条商品):', JSON.stringify({
      data: processedData.slice(0, 2),
      error: null
    }, null, 2))
    
    return NextResponse.json(response)
  } catch (error: unknown) {
    // 捕获其他错误
    console.error('❌ API 路由错误:', error)
    const err = error as { message?: string; hint?: string }
    return NextResponse.json(
      { 
        data: null,
        error: {
          message: err.message ?? '服务器错误，请稍后再试',
          hint: err.hint || '请检查 Supabase 表是否存在，以及 RLS 是否配置正确'
        }
      },
      { status: 500 }
    )
  }
}

