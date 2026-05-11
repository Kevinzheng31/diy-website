// API 路由：获取超级特惠商品（公共接口，前端使用）
// GET /api/deals
// 
// 唯一数据源：super_deal_products 表
// 不允许 JOIN products，不允许读旧表
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getDerivedStatus } from '@/utils/productAvailability'
import { resolveLanguageWithSettings } from '@/utils/i18n/language'
import { getLocalizedText } from '@/utils/i18n/common'

// MVP 稳定性修复：禁用缓存，确保管理员修改状态后前端立即生效
export const revalidate = 0
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { language, settings } = await resolveLanguageWithSettings(request)
    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY

    if (!supabaseAnonKey) {
      console.error('[Deals API] Missing Supabase anon key')
      return NextResponse.json({ data: [], error: 'Server config error' })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      supabaseAnonKey,
      { auth: { persistSession: false } }
    )

    // 查询所有上架的超级特惠商品（必须从 super_deal_products 表读取）
    // MVP 稳定性修复：只返回 status = ON_SALE 的商品
    // derived_status 会在后续计算（考虑库存），最终只有 ON_SALE 才会显示为可购买
    const { data, error } = await supabase
      .from('super_deal_products')
      .select(`
        id,
        title,
        deal_type,
        cover_image,
        original_price,
        deal_price,
        discount_percent,
        stock,
        status,
        order_index
      `)
      .eq('status', 'ON_SALE')  // MVP 稳定性修复：只返回上架商品
      .order('order_index', { ascending: true })

    // 详细记录查询结果（调试用）
    if (error) {
      console.error('[Deals] query error:', error)
      console.error('[Deals] error code:', error.code)
      console.error('[Deals] error message:', error.message)
      console.error('[Deals] error details:', error.details)
      return NextResponse.json({
        data: [],
        error: null
      })
    }

    console.log('[Deals] raw query result count:', (data || []).length)
    
    // 详细记录每条原始数据
    if (data && data.length > 0) {
      console.log('[Deals] 原始数据详情:')
      data.forEach((item: any, index: number) => {
        console.log(`[Deals] 数据[${index}]:`, {
          id: item.id,
          title: item.title,
          deal_type: item.deal_type,
          cover_image: item.cover_image || '(空)',
          original_price: item.original_price,
          deal_price: item.deal_price,
          discount_percent: item.discount_percent,
          stock: item.stock,
          is_active: item.is_active,
          order_index: item.order_index
        })
      })
    } else {
      console.warn('[Deals] ⚠️ 查询结果为空！可能原因：')
      console.warn('  1. super_deal_products 表中没有 is_active=true 的记录')
      console.warn('  2. RLS 策略阻止了查询')
      console.warn('  3. 表不存在或字段名错误')
    }

    // 处理价格计算逻辑：补齐 deal_price 和计算 display_discount_percent
    const processedData = (data || []).map((item: any) => {
      let finalDealPrice = item.deal_price
      let displayDiscountPercent = item.discount_percent

      // 如果 deal_price 为空但 discount_percent 有值，计算 deal_price
      if (!finalDealPrice && displayDiscountPercent) {
        finalDealPrice = Number(item.original_price) * (1 - displayDiscountPercent / 100)
      }

      // 如果 deal_price 有值但 discount_percent 为空，计算 discount_percent
      if (finalDealPrice && !displayDiscountPercent) {
        displayDiscountPercent = Math.round(
          ((Number(item.original_price) - Number(finalDealPrice)) / Number(item.original_price)) * 100
        )
      }

      // MVP 稳定性修复：计算 derived_status（只有 ON_SALE 或 OFF_SALE）
      const derivedStatus = getDerivedStatus({
        status: item.status || 'OFF_SALE',
        stock: Number(item.stock) || 0,
      })
      
      const localizedTitle = getLocalizedText({
        language,
        fallbackLanguage: settings.fallback_language,
        value: item.title,
        valueZh: item.title_zh,
        valueEn: item.title_en,
        translations: item.translations?.title,
        defaultValue: item.title || '',
      })

      return {
        id: item.id,
        title: localizedTitle,
        deal_type: item.deal_type,
        cover_image: item.cover_image,
        original_price: Number(item.original_price),
        deal_price: finalDealPrice ? Number(finalDealPrice) : null,
        discount_percent: displayDiscountPercent,
        display_discount_percent: displayDiscountPercent || 0,
        stock: Number(item.stock) || 0,
        status: item.status || 'OFF_SALE',
        derived_status: derivedStatus,  // 只会是 ON_SALE 或 OFF_SALE
        order_index: item.order_index || 0,
      }
    })

    console.log('[Deals] processed data count:', processedData.length)

    return NextResponse.json({
      data: processedData,
      error: null
    })
  } catch (error: unknown) {
    console.error('[Deals] fatal error:', error)
    const err = error as { message?: string; stack?: string }
    console.error('[Deals] error stack:', err.stack)
    return NextResponse.json(
      { data: [], error: null }
    )
  }
}

