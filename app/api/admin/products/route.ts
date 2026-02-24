/**
 * 管理员 API: 商品管理
 * POST /api/admin/products - 新建商品（严格校验）
 * GET /api/admin/products - 获取商品列表（管理员可看所有状态）
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyAdminUser } from '@/lib/supabase/adminAuth';
import { 
  validateSpecs, 
  successResponse, 
  errorResponse, 
  isValidDomain, 
  isValidStatus,
  type SpecsSchema,
  type ProductDomain,
  type ProductStatus
} from '@/lib/specsValidator';

// 创建 Supabase Service Role 客户端
function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

// 商品创建请求体
interface CreateProductRequest {
  name: string;
  subtitle?: string;
  description?: string;
  domain: ProductDomain;
  type_code: string;
  category_id: string;
  brand?: string;
  price_current: number;
  price_original?: number;
  currency?: string;
  images?: Array<{ url: string; alt?: string; sort_order?: number }>;
  specs: Record<string, unknown>;
  status?: ProductStatus;
  stock?: number;
}

/**
 * GET /api/admin/products - 获取商品列表
 */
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
    const typeCode = searchParams.get('type_code');
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('page_size') || '20');
    const search = searchParams.get('search');

    // 构建查询
    let query = supabase
      .from('products')
      .select(`
        *,
        categories:category_id (id, name, slug, domain)
      `, { count: 'exact' })
      .order('created_at', { ascending: false });

    // 过滤条件
    if (domain && isValidDomain(domain)) {
      query = query.eq('domain', domain);
    }
    if (typeCode) {
      query = query.eq('type_code', typeCode);
    }
    if (status && isValidStatus(status)) {
      query = query.eq('is_active', status === 'active');
    }
    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    // 分页
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('获取商品列表失败:', error);
      return NextResponse.json(
        errorResponse('DB_ERROR', '获取商品列表失败'),
        { status: 500 }
      );
    }

    return NextResponse.json(successResponse({
      items: data || [],
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize)
    }));
  } catch (error) {
    console.error('products GET API 错误:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/products - 新建商品
 */
export async function POST(request: NextRequest) {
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
    const body: CreateProductRequest = await request.json();
    const errors: Record<string, string> = {};

    // ==========================================
    // 1. 基础字段验证
    // ==========================================
    
    // name 必填
    if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
      errors['name'] = '商品名称不能为空';
    }

    // domain 必填且有效
    if (!body.domain) {
      errors['domain'] = 'domain 不能为空';
    } else if (!isValidDomain(body.domain)) {
      errors['domain'] = 'domain 必须是 parts/builds/peripherals';
    }

    // type_code 必填
    if (!body.type_code || typeof body.type_code !== 'string' || !body.type_code.trim()) {
      errors['type_code'] = 'type_code 不能为空';
    }

    // category_id 必填
    if (!body.category_id || typeof body.category_id !== 'string' || !body.category_id.trim()) {
      errors['category_id'] = 'category_id 不能为空';
    }

    // price_current 必填且大于 0
    if (body.price_current === undefined || body.price_current === null) {
      errors['price_current'] = '当前价格不能为空';
    } else if (typeof body.price_current !== 'number' || body.price_current <= 0) {
      errors['price_current'] = '当前价格必须大于 0';
    }

    // status 校验（如果提供）
    const status = body.status || 'draft';
    if (!isValidStatus(status)) {
      errors['status'] = 'status 必须是 draft/active/archived';
    }

    // 如果基础验证失败，直接返回
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', errors),
        { status: 400 }
      );
    }

    // ==========================================
    // 2. type_code 存在性和 domain 一致性验证
    // ==========================================
    const { data: productType, error: typeError } = await supabase
      .from('product_types')
      .select('code, domain, specs_schema, is_active')
      .eq('code', body.type_code)
      .single();

    if (typeError || !productType) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          type_code: `type_code "${body.type_code}" 不存在`
        }),
        { status: 400 }
      );
    }

    if (!productType.is_active) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          type_code: `type_code "${body.type_code}" 已被禁用`
        }),
        { status: 400 }
      );
    }

    if (productType.domain !== body.domain) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          domain: `domain 不匹配: 商品 domain (${body.domain}) != type domain (${productType.domain})`
        }),
        { status: 400 }
      );
    }

    // ==========================================
    // 3. category_id 存在性和 domain 一致性验证
    // ==========================================
    const { data: category, error: catError } = await supabase
      .from('categories')
      .select('id, domain, is_active')
      .eq('id', body.category_id)
      .single();

    if (catError || !category) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          category_id: `category_id "${body.category_id}" 不存在`
        }),
        { status: 400 }
      );
    }

    if (!category.is_active) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          category_id: `分类 "${body.category_id}" 已被禁用`
        }),
        { status: 400 }
      );
    }

    if (category.domain !== body.domain) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
          category_id: `domain 不匹配: 商品 domain (${body.domain}) != 分类 domain (${category.domain})`
        }),
        { status: 400 }
      );
    }

    // ==========================================
    // 4. specs 校验（根据 type 的 specs_schema）
    // ==========================================
    const specsSchema = productType.specs_schema as SpecsSchema;
    const specsValidation = validateSpecs(body.specs, specsSchema);
    
    if (!specsValidation.valid) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'specs 校验失败', specsValidation.errors),
        { status: 400 }
      );
    }

    // ==========================================
    // 5. 状态转换规则校验
    // ==========================================
    if (status === 'active') {
      // active 商品必须有价格和图片
      if (!body.price_current || body.price_current <= 0) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            status: '上架商品必须有有效价格'
          }),
          { status: 400 }
        );
      }
      
      if (!body.images || !Array.isArray(body.images) || body.images.length === 0) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            images: '上架商品必须至少有 1 张图片'
          }),
          { status: 400 }
        );
      }
    }

    // ==========================================
    // 6. 插入数据
    // ==========================================
    const insertData = {
      name: body.name.trim(),
      subtitle: body.subtitle?.trim() || null,
      description: body.description?.trim() || null,
      domain: body.domain,
      type_code: body.type_code,
      category_id: body.category_id,
      brand: body.brand?.trim() || null,
      price_current: body.price_current,
      price_original: body.price_original || null,
      currency: body.currency || 'CNY',
      images: body.images || [],
      image_url: body.images && body.images.length > 0 ? body.images[0].url : null,
      specs: body.specs || {},
      is_active: status === 'active',
      stock: body.stock ?? 0,
    };

    const { data: product, error: insertError } = await supabase
      .from('products')
      .insert([insertData])
      .select(`
        *,
        categories:category_id (id, name, slug, domain)
      `)
      .single();

    if (insertError) {
      console.error('插入商品失败:', insertError);
      
      // 解析触发器错误
      if (insertError.message.includes('Domain mismatch')) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', insertError.message),
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        errorResponse('DB_ERROR', `创建商品失败: ${insertError.message}`),
        { status: 500 }
      );
    }

    console.log('商品创建成功:', product.id, product.name);

    return NextResponse.json(successResponse(product), { status: 201 });
  } catch (error) {
    console.error('products POST API 错误:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}
