// API 路由：获取今日特价（首页展示）
// GET /api/home/daily-deals
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    // ==================================================
    // 【第一步：打印筛选条件和当前时间】
    // ==================================================
    const now = new Date().toISOString()
    
    // TODO: remove debug later - 调试信息，生产环境需移除
    const debug: any = {}
    debug.now = now
    
    console.log('========== [DailyDeals] 调试信息 ==========')
    console.log('[DailyDeals] 当前服务器时间 now:', now)
    console.log('[DailyDeals] 筛选条件:')
    console.log('  - is_active = true')
    console.log('  - start_at <=', now)
    console.log('  - (end_at IS NULL OR end_at >=', now, ')')
    console.log('==========================================')

    // ==================================================
    // 【第三步：检查数据库里实际数据（调试查询）】
    // ==================================================
    const { data: debugData, error: debugError } = await supabase
      .from('home_daily_deals')
      .select('id, is_active, start_at, end_at, order_index, sort, product_id, created_at')
      .order('created_at', { ascending: false })
      .limit(10)
    
    console.log('[DailyDeals] 数据库实际数据（最近10条）:')
    if (debugError) {
      console.error('[DailyDeals] 调试查询错误:', debugError)
    } else {
      console.log('[DailyDeals] 总记录数:', debugData?.length || 0)
      debugData?.forEach((record: any, index: number) => {
        console.log(`  [${index + 1}] id=${record.id}, is_active=${record.is_active}, start_at=${record.start_at}, end_at=${record.end_at || 'NULL'}, order_index=${record.order_index ?? 'NULL'}, sort=${record.sort ?? 'NULL'}, product_id=${record.product_id}`)
      })
    }
    console.log('==========================================')

    // ==================================================
    // 【第二步：查询所有启用的特价】
    // ==================================================
    const { data: allData, error: queryError } = await supabase
      .from('home_daily_deals')
      .select(`
        *,
        product:products!product_id (
          id,
          name,
          image_url,
          price_current,
          price_original,
          status,
          stock
        )
      `)
      .eq('is_active', true)
      .lte('start_at', now)

    // TODO: remove debug later - 记录原始查询结果数量
    debug.rawCount = allData?.length || 0
    
    console.log('[DailyDeals] 查询后的原始数据条数 (allData):', allData?.length || 0)
    if (allData && allData.length > 0) {
      console.log('[DailyDeals] 原始数据详情:')
      allData.forEach((deal: any, index: number) => {
        console.log(`  [${index + 1}] id=${deal.id}, product_id=${deal.product_id}, product=${deal.product ? 'EXISTS' : 'NULL'}, start_at=${deal.start_at}, end_at=${deal.end_at || 'NULL'}`)
      })
    }

    if (queryError) {
      console.error('[DailyDeals] query error:', queryError)
      // TODO: remove debug later
      return NextResponse.json(
        { data: [], debug, error: null }
      )
    }

    // ==================================================
    // 【第二步：检查过滤逻辑】
    // ==================================================
    console.log('[DailyDeals] 开始过滤数据...')
    
    // 1. 过滤掉没有 product 的记录，以及下架商品（修复：使用正确的状态值 ON_SALE）
    let filteredData = (allData || []).filter((deal: any) => {
      const hasProduct = deal.product && deal.product.id
      if (!hasProduct) {
        console.log(`  [过滤] id=${deal.id}: 没有 product 数据`)
        return false
      }
      
      // 修复：过滤掉非在售商品（status != 'ON_SALE'），匹配当前数据库状态机
      const isOnSale = deal.product.status === 'ON_SALE'
      if (!isOnSale) {
        console.log(`  [过滤] id=${deal.id}: 商品不在售 (status=${deal.product.status})`)
        return false
      }
      
      return true
    })
    
    // TODO: remove debug later - 记录过滤 product 后的数量
    debug.afterProductFilter = filteredData.length
    
    console.log(`[DailyDeals] 过滤 product 后剩余: ${filteredData.length} 条`)

    // 2. 手动过滤：end_at IS NULL OR end_at >= now
    const beforeEndAtFilter = filteredData.length
    filteredData = filteredData.filter((deal: any) => {
      if (!deal.end_at) {
        // end_at 为 NULL，长期有效
        return true
      }
      const endAtDate = new Date(deal.end_at)
      const nowDate = new Date(now)
      const isValid = endAtDate >= nowDate
      if (!isValid) {
        console.log(`  [过滤] id=${deal.id}: end_at=${deal.end_at} < now=${now}`)
      }
      return isValid
    })
    console.log(`[DailyDeals] 过滤 end_at 后剩余: ${filteredData.length} 条 (过滤掉 ${beforeEndAtFilter - filteredData.length} 条)`)

    // 3. 去重：同一 product_id 只保留一个，优先保留 order_index 最小的
    const productMap = new Map<string, any>()
    filteredData.forEach((deal: any) => {
      const productId = deal.product.id
      const existingDeal = productMap.get(productId)
      
      if (!existingDeal) {
        productMap.set(productId, deal)
      } else {
        // 比较 order_index（兼容 sort），保留较小的
        const existingIndex = existingDeal.order_index ?? existingDeal.sort ?? 0
        const currentIndex = deal.order_index ?? deal.sort ?? 0
        if (currentIndex < existingIndex) {
          productMap.set(productId, deal)
        }
      }
    })
    
    // 转换为数组
    filteredData = Array.from(productMap.values())

    // 4. 排序：先按 order_index，再按 sort（兼容历史字段）
    filteredData.sort((a: any, b: any) => {
      // 优先使用 order_index，如果为 null，再用 sort
      const aIndex = a.order_index ?? a.sort ?? 0
      const bIndex = b.order_index ?? b.sort ?? 0
      
      if (aIndex !== bIndex) {
        return aIndex - bIndex
      }
      
      // 如果 order_index 相同，再按 sort 排序（如果存在）
      const aSort = a.sort ?? 0
      const bSort = b.sort ?? 0
      return aSort - bSort
    })

    const count = filteredData.length
    
    // 记录最终过滤后的数量和商品ID列表（用于验证数据一致性）
    const productIds = filteredData.map((deal: any) => deal.product?.id).filter(Boolean)
    
    console.log('[DailyDeals] 最终过滤后的数量:', count)
    console.log('[DailyDeals] 最终返回的商品ID列表:', productIds)
    if (count > 0) {
      console.log('[DailyDeals] 最终返回的数据（前5条）:')
      filteredData.slice(0, 5).forEach((deal: any, index: number) => {
        console.log(`  [${index + 1}] id=${deal.id}, product_id=${deal.product?.id}, order_index=${deal.order_index ?? deal.sort ?? 'NULL'}, is_active=${deal.is_active}`)
      })
    } else {
      console.log('[DailyDeals] ⚠️ 警告：没有符合条件的特价商品！')
      console.log('[DailyDeals] 可能的原因:')
      console.log('  1. 数据库中没有 is_active=true 的记录')
      console.log('  2. 所有记录的 start_at > 当前时间（未开始）')
      console.log('  3. 所有记录的 end_at < 当前时间（已过期）')
      console.log('  4. 所有记录都没有关联的 product 数据')
    }
    console.log('==========================================')

    // TODO: remove debug later - 临时返回调试信息，生产环境需移除 debug 字段
    return NextResponse.json({
      data: filteredData,
      debug,
      error: null
    })
  } catch (error: unknown) {
    console.error('[DailyDeals] fatal error:', error)
    // TODO: remove debug later
    const debug: any = { error: 'Exception occurred' }
    return NextResponse.json(
      { data: [], debug, error: null }
    )
  }
}

