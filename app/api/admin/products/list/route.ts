// Admin API 路由：商品管理 - 获取列表
// GET /api/admin/products/list
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { getDerivedStatus } from '@/utils/productAvailability'

export async function GET(request: NextRequest) {
  try {
    // 验证管理员权限
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json(
        { data: null, error: '无权限访问' },
        { status: 403 }
      )
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    console.log('[admin/products] loading all products...')

    // ❗ 不要过滤 is_active，后台需要看到所有商品
    const { data, error } = await supabase
      .from('products')
      .select('*')

    if (error) {
      console.error('[admin/products] error:', error)
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    console.log(`[admin/products] loaded ${data?.length || 0} products`)

    // 为每个商品计算 derived_status，并统一图片主图字段回退
    const productsWithStatus = (data || []).map((product: any) => {
      const firstImageFromImages = Array.isArray(product.images)
        ? product.images.find((img: any) => typeof img?.url === 'string' && img.url.trim() !== '')?.url || null
        : null
      const resolvedImage = product.main_image_url || product.image_url || firstImageFromImages || null

      return {
        ...product,
        main_image_url: resolvedImage,
        image_url: resolvedImage,
        derived_status: getDerivedStatus({
          status: product.is_active ? 'active' : 'draft',
          stock: product.stock,
          scheduled_at: product.scheduled_at || null
        })
      }
    })

    return NextResponse.json({ data: productsWithStatus, error: null })
  } catch (err: any) {
    console.error('[admin/products] fatal:', err)
    return NextResponse.json({ data: null, error: err.message }, { status: 500 })
  }
}

