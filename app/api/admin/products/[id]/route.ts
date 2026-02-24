/**
 * 管理员 API: 单个商品管理
 * GET /api/admin/products/[id] - 获取商品详情
 * PUT /api/admin/products/[id] - 更新商品（严格校验）
 * DELETE /api/admin/products/[id] - 删除商品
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

// 商品更新请求体（上下线统一使用 is_active）
interface UpdateProductRequest {
  name?: string;
  subtitle?: string;
  description?: string;
  domain?: ProductDomain;
  type_code?: string;
  category_id?: string;
  brand?: string;
  price_current?: number;
  price_original?: number;
  currency?: string;
  images?: Array<{ url: string; alt?: string; sort_order?: number }>;
  specs?: Record<string, unknown>;
  status?: ProductStatus;  // 兼容：会映射为 is_active
  is_active?: boolean;
  stock?: number;
}

/**
 * GET /api/admin/products/[id] - 获取商品详情
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    
    // 验证管理员身份
    const adminResult = await verifyAdminUser(request);
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(
        errorResponse('UNAUTHORIZED', '需要管理员权限'),
        { status: 401 }
      );
    }

    const supabase = createServiceClient();

    const { data: product, error } = await supabase
      .from('products')
      .select(`
        *,
        categories:category_id (id, name, slug, domain),
        product_type:type_code (code, name, domain, specs_schema)
      `)
      .eq('id', productId)
      .single();

    if (error || !product) {
      return NextResponse.json(
        errorResponse('NOT_FOUND', '商品不存在'),
        { status: 404 }
      );
    }

    return NextResponse.json(successResponse(product));
  } catch (error) {
    console.error('products GET API 错误:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/products/[id] - 更新商品
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    
    // 验证管理员身份
    const adminResult = await verifyAdminUser(request);
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(
        errorResponse('UNAUTHORIZED', '需要管理员权限'),
        { status: 401 }
      );
    }

    const supabase = createServiceClient();
    const body: UpdateProductRequest = await request.json();
    const errors: Record<string, string> = {};

    // ==========================================
    // 1. 获取当前商品信息
    // ==========================================
    const { data: currentProduct, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (fetchError || !currentProduct) {
      return NextResponse.json(
        errorResponse('NOT_FOUND', '商品不存在'),
        { status: 404 }
      );
    }

    // 合并当前数据和更新数据
    const finalDomain = body.domain || currentProduct.domain;
    const finalTypeCode = body.type_code || currentProduct.type_code;
    const finalCategoryId = body.category_id || currentProduct.category_id;
    const finalIsActive = body.is_active !== undefined
      ? body.is_active
      : (body.status !== undefined ? body.status === 'active' : currentProduct.is_active);
    const finalSpecs = body.specs !== undefined ? body.specs : currentProduct.specs;
    const finalImages = body.images !== undefined ? body.images : currentProduct.images;
    const finalPriceCurrent = body.price_current !== undefined ? body.price_current : currentProduct.price_current;

    // ==========================================
    // 2. 基础字段验证
    // ==========================================
    
    // name 验证（如果提供）
    if (body.name !== undefined && (!body.name || !body.name.trim())) {
      errors['name'] = '商品名称不能为空';
    }

    // domain 验证（如果提供）
    if (body.domain !== undefined && !isValidDomain(body.domain)) {
      errors['domain'] = 'domain 必须是 parts/builds/peripherals';
    }

    // status 验证（如果提供，兼容旧前端）
    if (body.status !== undefined && !isValidStatus(body.status)) {
      errors['status'] = 'status 必须是 draft/active/archived';
    }
    if (body.is_active !== undefined && typeof body.is_active !== 'boolean') {
      errors['is_active'] = 'is_active 必须为布尔值';
    }

    // 如果基础验证失败，直接返回
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '请求参数验证失败', errors),
        { status: 400 }
      );
    }

    // ==========================================
    // 3. type_code 存在性和 domain 一致性验证
    // ==========================================
    if (finalTypeCode) {
      const { data: productType, error: typeError } = await supabase
        .from('product_types')
        .select('code, domain, specs_schema, is_active')
        .eq('code', finalTypeCode)
        .single();

      if (typeError || !productType) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            type_code: `type_code "${finalTypeCode}" 不存在`
          }),
          { status: 400 }
        );
      }

      if (!productType.is_active) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            type_code: `type_code "${finalTypeCode}" 已被禁用`
          }),
          { status: 400 }
        );
      }

      if (productType.domain !== finalDomain) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            domain: `domain 不匹配: 商品 domain (${finalDomain}) != type domain (${productType.domain})`
          }),
          { status: 400 }
        );
      }

      // specs 校验
      if (body.specs !== undefined || body.type_code !== undefined) {
        const specsSchema = productType.specs_schema as SpecsSchema;
        const specsValidation = validateSpecs(finalSpecs as Record<string, unknown>, specsSchema);
        
        if (!specsValidation.valid) {
          return NextResponse.json(
            errorResponse('VALIDATION_ERROR', 'specs 校验失败', specsValidation.errors),
            { status: 400 }
          );
        }
      }
    }

    // ==========================================
    // 4. category_id 存在性和 domain 一致性验证
    // ==========================================
    if (finalCategoryId) {
      const { data: category, error: catError } = await supabase
        .from('categories')
        .select('id, domain, is_active')
        .eq('id', finalCategoryId)
        .single();

      if (catError || !category) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            category_id: `category_id "${finalCategoryId}" 不存在`
          }),
          { status: 400 }
        );
      }

      if (!category.is_active) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            category_id: `分类 "${finalCategoryId}" 已被禁用`
          }),
          { status: 400 }
        );
      }

      if (category.domain !== finalDomain) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            category_id: `domain 不匹配: 商品 domain (${finalDomain}) != 分类 domain (${category.domain})`
          }),
          { status: 400 }
        );
      }
    }

    // ==========================================
    // 5. 上架规则校验（is_active = true 时）
    // ==========================================
    if (finalIsActive) {
      if (!finalPriceCurrent || finalPriceCurrent <= 0) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            status: '上架商品必须有有效价格'
          }),
          { status: 400 }
        );
      }
      if (!finalImages || !Array.isArray(finalImages) || finalImages.length === 0) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '请求参数验证失败', {
            images: '上架商品必须至少有 1 张图片'
          }),
          { status: 400 }
        );
      }
    }

    // ==========================================
    // 6. 构建更新数据
    // ==========================================
    const updateData: Record<string, unknown> = {};
    
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.subtitle !== undefined) updateData.subtitle = body.subtitle?.trim() || null;
    if (body.description !== undefined) updateData.description = body.description?.trim() || null;
    if (body.domain !== undefined) updateData.domain = body.domain;
    if (body.type_code !== undefined) updateData.type_code = body.type_code;
    if (body.category_id !== undefined) updateData.category_id = body.category_id;
    if (body.brand !== undefined) updateData.brand = body.brand?.trim() || null;
    if (body.price_current !== undefined) updateData.price_current = body.price_current;
    if (body.price_original !== undefined) updateData.price_original = body.price_original;
    if (body.currency !== undefined) updateData.currency = body.currency;
    if (body.images !== undefined) {
      updateData.images = body.images;
      // 兼容旧字段 image_url
      updateData.image_url = body.images && body.images.length > 0 ? body.images[0].url : null;
    }
    if (body.specs !== undefined) updateData.specs = body.specs;
    if (body.is_active !== undefined) updateData.is_active = body.is_active;
    else if (body.status !== undefined) updateData.is_active = body.status === 'active';
    if (body.stock !== undefined) updateData.stock = body.stock;

    // 如果没有需要更新的字段
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(successResponse(currentProduct));
    }

    // ==========================================
    // 7. 执行更新
    // ==========================================
    const { data: product, error: updateError } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', productId)
      .select(`
        *,
        categories:category_id (id, name, slug, domain)
      `)
      .single();

    if (updateError) {
      console.error('更新商品失败:', updateError);
      
      // 解析触发器错误
      if (updateError.message.includes('Domain mismatch')) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', updateError.message),
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        errorResponse('DB_ERROR', `更新商品失败: ${updateError.message}`),
        { status: 500 }
      );
    }

    console.log('商品更新成功:', product.id, product.name);

    return NextResponse.json(successResponse(product));
  } catch (error) {
    console.error('products PUT API 错误:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/products/[id] - 删除商品
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    
    // 验证管理员身份
    const adminResult = await verifyAdminUser(request);
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(
        errorResponse('UNAUTHORIZED', '需要管理员权限'),
        { status: 401 }
      );
    }

    const supabase = createServiceClient();

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (error) {
      console.error('删除商品失败:', error);
      return NextResponse.json(
        errorResponse('DB_ERROR', `删除商品失败: ${error.message}`),
        { status: 500 }
      );
    }

    return NextResponse.json(successResponse({ deleted: true }));
  } catch (error) {
    console.error('products DELETE API 错误:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}

// 保留 PATCH 方法用于兼容旧代码
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PUT(request, context);
}
