// API 路由：从 Supabase 读取 products 表数据
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { getDerivedStatus } from '@/utils/productAvailability'

// MVP 稳定性修复：禁用缓存，确保管理员修改状态后前端立即生效
export const revalidate = 0
export const dynamic = 'force-dynamic'

/**
 * GET /api/products
 * 从 Supabase 的 products 表中读取产品数据，支持按分类、产品域和价格区间筛选
 * 
 * 查询参数：
 * - category: 分类 slug（可选，支持多个，用逗号分隔），如 ?category=gpu,cpu
 * - domain: 产品域筛选（可选），如 ?domain=part / ?domain=build / ?domain=peripheral
 * - min_price: 最低价格（可选）
 * - max_price: 最高价格（可选）
 * 
 * 返回格式：{ data, error }
 * 
 * 数据格式：
 * - 通过 category_id JOIN categories 表获取分类信息（name, slug, domain）
 * - 返回数据中包含 category 字段（值为 categories.name），用于前端显示
 * - 返回数据中包含 product_domain 字段，用于产品域筛选
 */
export async function GET(request: NextRequest) {
  try {
    // 获取查询参数
    const searchParams = request.nextUrl.searchParams
    const categoryParam = searchParams.get('category') // 支持逗号分隔的多分类
    const domainParam = searchParams.get('domain') // 产品域筛选
    const minPrice = searchParams.get('min_price')
    const maxPrice = searchParams.get('max_price')
    const sortParam = searchParams.get('sort') // 排序参数

    // 解析多分类参数
    const categorySlugs = categoryParam 
      ? categoryParam.split(',').map(s => s.trim()).filter(Boolean)
      : []

    console.log('🔍 查询商品列表')
    console.log('  - 产品域筛选:', domainParam || '全部')
    console.log('  - 分类筛选:', categorySlugs.length > 0 ? categorySlugs.join(', ') : '全部')
    console.log('  - 价格区间:', minPrice || '不限', '~', maxPrice || '不限')

    // 构建查询：使用显式 FK 指定 embed 关系，避免多关系歧义报错
    // 必须使用 !products_category_id_fkey，禁止隐式 categories(*)
    // 返回 product.category { id, name, slug, domain }，前端无需修改
    // is_active：兼容迁移前 NULL（视为上架），仅排除 false
    let query = supabaseServer
      .from('products')
      .select(`
        *,
        category:categories!products_category_id_fkey (
          id,
          name,
          slug,
          domain
        )
      `)
      .or('is_active.is.null,is_active.eq.true')

    // 排序逻辑：根据 sort 参数决定排序字段
    if (sortParam === 'new') {
      // 新品上市：优先使用 published_at，如果不存在则使用 created_at
      query = query.order('published_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
    } else {
      // 默认排序：按创建时间倒序
      query = query.order('created_at', { ascending: false })
    }

    // 产品域筛选：仅使用 products.domain（数据库真实字段，product_domain 已废弃/不存在）
    if (domainParam) {
      const domainMapping: Record<string, string[]> = {
        'parts': ['parts', 'part'],
        'part': ['parts', 'part'],
        'builds': ['builds', 'build'],
        'build': ['builds', 'build'],
        'peripherals': ['peripherals', 'peripheral'],
        'peripheral': ['peripherals', 'peripheral'],
      };
      const validDomains = domainMapping[domainParam];
      if (validDomains?.length) {
        query = query.in('domain', validDomains);
        console.log('  - 应用产品域筛选:', domainParam, '-> 匹配:', validDomains);
      }
    }

    // 价格区间筛选
    if (minPrice) {
      const min = parseFloat(minPrice)
      if (!isNaN(min)) {
        query = query.gte('price_current', min)
        console.log('  - 应用最低价格筛选: >=', min)
      }
    }
    if (maxPrice) {
      const max = parseFloat(maxPrice)
      if (!isNaN(max)) {
        query = query.lte('price_current', max)
        console.log('  - 应用最高价格筛选: <=', max)
      }
    }

    // 层级分类筛选：支持父级 slug（如 peripherals）与叶子 slug（如 monitor）
    // - 父级：返回所有 category.parent_id = 该分类 id 的商品（即该父级下所有子分类商品）
    // - 叶子：返回 category_id = 该分类 id 的商品
    const categoryFilterIds: string[] = []

    if (categorySlugs.length > 0) {
      console.log('📂 按分类筛选，slugs:', categorySlugs)

      const { data: categoriesBySlug } = await supabaseServer
        .from('categories')
        .select('id, name, slug')
        .in('slug', categorySlugs)

      if (categoriesBySlug && categoriesBySlug.length > 0) {
        for (const cat of categoriesBySlug) {
          const { data: children } = await supabaseServer
            .from('categories')
            .select('id')
            .eq('parent_id', cat.id)

          if (children && children.length > 0) {
            categoryFilterIds.push(...children.map((c: { id: string }) => c.id))
            console.log('  ✅ 父级分类:', cat.name, '(slug:', cat.slug, ') → 子分类数:', children.length)
          } else {
            categoryFilterIds.push(cat.id)
            console.log('  ✅ 叶子分类:', cat.name, '(slug:', cat.slug, ', ID:', cat.id, ')')
          }
        }
        const uniqueIds = [...new Set(categoryFilterIds)]
        categoryFilterIds.length = 0
        categoryFilterIds.push(...uniqueIds)
      }

      if (categoryFilterIds.length === 0) {
        const domainMapping: Record<string, string[]> = {
          peripherals: ['peripherals', 'peripheral'],
          peripheral: ['peripherals', 'peripheral'],
          parts: ['parts', 'part'],
          part: ['parts', 'part'],
          builds: ['builds', 'build'],
          build: ['builds', 'build'],
        }
        for (const slug of categorySlugs) {
          const domains = domainMapping[slug] ?? [slug]
          const { data: byDomain } = await supabaseServer
            .from('categories')
            .select('id')
            .in('domain', domains)
          if (byDomain?.length) {
            categoryFilterIds.push(...byDomain.map((c: { id: string }) => c.id))
          }
        }
        const uniqueByDomain = [...new Set(categoryFilterIds)]
        categoryFilterIds.length = 0
        categoryFilterIds.push(...uniqueByDomain)
        if (categoryFilterIds.length > 0) {
          console.log('  ✅ 按 domain 解析 slugs:', categorySlugs, '→ 分类数:', categoryFilterIds.length)
        }
      }

      // 仅在有有效分类 ID 时应用过滤，避免 WHERE category_id IN () 导致 0 条结果
      if (categoryFilterIds.length > 0) {
        query = query.in('category_id', categoryFilterIds)
      } else {
        console.warn('⚠️ 未找到任何匹配的分类')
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
    // 使用 categories!products_category_id_fkey 后，category 是单个对象（不是数组）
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
      
      // 计算derived_status（统一状态模型，支持 is_active）
      const derivedStatus = getDerivedStatus({
        is_active: product.is_active,
        stock: product.stock,
        scheduled_at: product.scheduled_at || null
      })
      
      // 产品域统一用 products.domain（表真实字段），无则用 category.domain
      const productDomain = product.domain ?? product.category?.domain ?? 'part';
      if (product.category && typeof product.category === 'object' && product.category.name) {
        return {
          ...product,
          category: product.category.name,
          category_slug: product.category.slug,
          category_id: product.category.id || product.category_id,
          product_domain: productDomain,
          main_image_url: imageUrl,
          image_url: imageUrl,
          gallery: gallery,
          derived_status: derivedStatus,
        };
      }
      console.warn('⚠️ 商品缺少分类信息:', product.id, 'category_id:', product.category_id, 'category:', product.category);
      return {
        ...product,
        category: '未分类',
        category_slug: null,
        category_id: product.category_id || null,
        product_domain: productDomain,
        main_image_url: imageUrl,
        image_url: imageUrl,
        gallery: gallery,
        derived_status: derivedStatus,
      };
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

