/**
 * 管理员 API: 商品类型
 * GET /api/admin/product-types - 获取商品类型列表（含 specs_schema）
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyAdminUser } from '@/lib/supabase/adminAuth';
import { successResponse, errorResponse, isValidDomain } from '@/lib/specsValidator';

// 创建 Supabase Service Role 客户端
function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export async function GET(request: NextRequest) {
  try {
    // 验证管理员身份
    const adminResult = await verifyAdminUser(request);
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(
        errorResponse('UNAUTHORIZED', '需要管理员权限'),
        { status: 401 }
      );
    }

    const supabase = createServiceClient();
    
    // 获取查询参数
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain');
    const activeOnly = searchParams.get('active_only') !== 'false';

    // 构建查询
    let query = supabase
      .from('product_types')
      .select('*')
      .order('domain')
      .order('sort_order');

    // domain 过滤
    if (domain) {
      if (!isValidDomain(domain)) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', `无效的 domain: ${domain}，必须是 parts/builds/peripherals`),
          { status: 400 }
        );
      }
      query = query.eq('domain', domain);
    }

    // 是否只返回启用的类型
    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      console.error('获取商品类型失败:', error);
      return NextResponse.json(
        errorResponse('DB_ERROR', '获取商品类型失败'),
        { status: 500 }
      );
    }

    return NextResponse.json(successResponse(data || []));
  } catch (error) {
    console.error('product-types API 错误:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}
