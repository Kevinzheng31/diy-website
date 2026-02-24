// API 路由：从 Supabase 读取 categories 表数据
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { buildNavCategoryGroups } from '@/lib/data/categories'
import type { Category, CategoriesByDomain, ProductDomain } from '@/types/category'

// MVP 稳定性修复：禁用缓存，确保数据一致性
export const revalidate = 0
export const dynamic = 'force-dynamic'

/**
 * GET /api/categories
 * 从 Supabase 的 categories 表中读取所有分类数据
 * 
 * 查询参数：
 * - grouped: 是否按 domain 分组返回（'true' 表示分组）
 * - domain: 筛选指定的产品域（'part'|'build'|'peripheral'）
 * 
 * 返回格式：
 * - 默认: { data: Category[], error }
 * - grouped=true: { data: { part: [], build: [], peripheral: [] }, error }
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const grouped = searchParams.get('grouped') === 'true'
    const forNav = searchParams.get('for') === 'nav'
    const domainFilter = searchParams.get('domain') as ProductDomain | null

    // 从 Supabase 查询 categories 表，按 domain 和 sort_order 排序
    // P0 修复：只返回 is_active=true 的分类
    // P1-1 修复：字段名统一为 sort_order（数据库真实字段），移除不存在的 order_index
    let query = supabaseServer
      .from('categories')
      .select('id, name, slug, domain, sort_order, image_url, icon_url, is_active, created_at, updated_at')
      .eq('is_active', true) // P0 修复：只返回启用的分类
      .order('domain', { ascending: true })
      .order('sort_order', { ascending: true, nullsFirst: false })

    // 如果指定了 domain 筛选（支持新旧值）
    if (domainFilter) {
      // 映射旧值到新值
      const domainMapping: Record<string, string[]> = {
        'parts': ['parts', 'part'],
        'part': ['parts', 'part'],
        'builds': ['builds', 'build'],
        'build': ['builds', 'build'],
        'peripherals': ['peripherals', 'peripheral'],
        'peripheral': ['peripherals', 'peripheral'],
      }
      const validDomains = domainMapping[domainFilter]
      if (validDomains) {
        query = query.in('domain', validDomains)
      } else {
        query = query.eq('domain', domainFilter)
      }
    }

    const { data, error } = await query

    // 【STEP 1: 检查查询是否被调用多次】
    console.log('[API_CALL_TRACE] /api/categories GET 被调用，forNav=', forNav, 'domainFilter=', domainFilter)

    // 如果查询出错，返回错误信息
    if (error) {
      console.error('Supabase 查询错误:', error)
      return NextResponse.json(
        { 
          data: null,
          error: {
            message: error.message,
            hint: error.hint || '请检查 Supabase categories 表是否存在，以及 RLS 策略是否正确配置'
          }
        },
        { status: 500 }
      )
    }

    // 【STEP 2: 来源标签化日志】打印原始数据来源
    console.log('[MENU_SOURCE:supabase_categories_table]', data?.map((item: any) => `${item.name}(${item.slug})`).join(', ') || '无数据')
    
    // 【诊断日志 Step 1】打印原始查询结果
    console.log('=== API /api/categories 原始数据诊断 ===')
    console.log('原始数组长度:', data?.length ?? 0)
    if (data && data.length > 0) {
      // 打印每个 item 的关键字段
      console.log('原始数据项（前10条）:')
      data.slice(0, 10).forEach((item: any, idx: number) => {
        console.log(`  [${idx}] id=${item.id}, slug=${item.slug}, name=${item.name}, domain=${item.domain}, parent_id=${item.parent_id || 'N/A'}`)
      })
      // 按 id 分组计数
      const idCountMap = new Map<number | string, number>()
      const slugCountMap = new Map<string, number>()
      data.forEach((item: any) => {
        idCountMap.set(item.id, (idCountMap.get(item.id) || 0) + 1)
        slugCountMap.set(item.slug || '', (slugCountMap.get(item.slug || '') || 0) + 1)
      })
      console.log('按 id 分组计数（重复项）:')
      idCountMap.forEach((count, id) => {
        if (count > 1) console.log(`  id=${id}: 出现 ${count} 次`)
      })
      console.log('按 slug 分组计数（重复项）:')
      slugCountMap.forEach((count, slug) => {
        if (count > 1) console.log(`  slug=${slug}: 出现 ${count} 次`)
      })
      if (Array.from(idCountMap.values()).every(c => c === 1) && Array.from(slugCountMap.values()).every(c => c === 1)) {
        console.log('✓ 原始数据无重复（按 id 和 slug 检查）')
      } else {
        console.log('✗ 原始数据存在重复！')
      }
    }
    console.log('========================================')

    // 处理数据并按 slug 去重（避免下拉/侧栏重复显示）
    // 【修复】使用 Map 确保按 slug 严格去重，如果遇到重复的 slug，保留第一个
    const bySlug = new Map<string, Category>()
    const duplicateSlugs: string[] = []
    for (const category of data || []) {
      const slug = (category.slug || '').trim()
      if (!slug) continue
      if (bySlug.has(slug)) {
        duplicateSlugs.push(slug)
        console.log(`  ⚠️ API 层检测到重复 slug: ${slug} (id=${category.id}), 跳过重复项`)
        continue
      }
      bySlug.set(slug, {
        ...category,
        domain: category.domain || 'part',
        sort_order: category.sort_order ?? 0,
        image_url: category.image_url && String(category.image_url).trim() !== '' ? category.image_url : null,
        icon_url: category.icon_url && String(category.icon_url).trim() !== '' ? category.icon_url : null,
      } as Category)
    }
    if (duplicateSlugs.length > 0) {
      console.log(`  ⚠️ API 层共跳过 ${duplicateSlugs.length} 个重复的 slug`)
    }
    const processedData = Array.from(bySlug.values()).sort(
      (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999)
    )

    // 【诊断日志 Step 1 续】打印处理后数据
    console.log('处理后数组长度:', processedData.length)
    const processedIdCountMap = new Map<number | string, number>()
    const processedSlugCountMap = new Map<string, number>()
    processedData.forEach((item) => {
      processedIdCountMap.set(item.id, (processedIdCountMap.get(item.id) || 0) + 1)
      processedSlugCountMap.set(item.slug || '', (processedSlugCountMap.get(item.slug || '') || 0) + 1)
    })
    console.log('处理后按 id 分组计数（重复项）:')
    processedIdCountMap.forEach((count, id) => {
      if (count > 1) console.log(`  id=${id}: 出现 ${count} 次`)
    })
    console.log('处理后按 slug 分组计数（重复项）:')
    processedSlugCountMap.forEach((count, slug) => {
      if (count > 1) console.log(`  slug=${slug}: 出现 ${count} 次`)
    })

    if (forNav) {
      const navGroups = buildNavCategoryGroups(processedData)
      // 【诊断日志 Step 2】打印导航分组结果
      console.log('=== buildNavCategoryGroups 分组结果 ===')
      console.log('分组数量:', navGroups.length)
      navGroups.forEach((group, idx) => {
        console.log(`分组 [${idx}] domain=${group.domain}, label=${group.label}, children数量=${group.children.length}`)
        const slugCountInGroup = new Map<string, number>()
        group.children.forEach(ch => {
          slugCountInGroup.set(ch.slug, (slugCountInGroup.get(ch.slug) || 0) + 1)
        })
        slugCountInGroup.forEach((count, slug) => {
          if (count > 1) console.log(`  ✗ 重复: slug=${slug} 在 ${group.label} 中出现 ${count} 次`)
        })
        if (group.children.length > 0) {
          console.log(`  前5个子项:`, group.children.slice(0, 5).map(ch => `${ch.slug}(${ch.label})`).join(', '))
        }
      })
      console.log('========================================')
      return NextResponse.json({
        data: navGroups,
        error: null,
      })
    }

    if (grouped) {
      const groupedData: CategoriesByDomain = {
        part: processedData.filter(c => {
          const domain = String(c.domain || '')
          return domain === 'part' || domain === 'parts'
        }),
        build: processedData.filter(c => {
          const domain = String(c.domain || '')
          return domain === 'build' || domain === 'builds'
        }),
        peripheral: processedData.filter(c => {
          const domain = String(c.domain || '')
          return domain === 'peripheral' || domain === 'peripherals'
        }),
      }
      return NextResponse.json({ data: groupedData, error: null })
    }

    return NextResponse.json({ data: processedData, error: null })
  } catch (error: unknown) {
    // 捕获其他错误
    console.error('API 路由错误:', error)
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

