/**
 * 绠＄悊鍛?API: 鍗曚釜鍟嗗搧绠＄悊
 * GET /api/admin/products/[id] - 鑾峰彇鍟嗗搧璇︽儏
 * PUT /api/admin/products/[id] - 鏇存柊鍟嗗搧锛堜弗鏍兼牎楠岋級
 * DELETE /api/admin/products/[id] - 鍒犻櫎鍟嗗搧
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
import { buildBilingualText } from '@/utils/i18n/autoTranslate';

// 鍒涘缓 Supabase Service Role 瀹㈡埛绔?
function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

// 鍟嗗搧鏇存柊璇锋眰浣擄紙涓婁笅绾跨粺涓€浣跨敤 is_active锛?
interface UpdateProductRequest {
  name?: string;
  name_en?: string;
  subtitle?: string;
  subtitle_en?: string;
  description?: string;
  description_en?: string;
  domain?: ProductDomain;
  type_code?: string;
  category_id?: string;
  brand?: string;
  price_current?: number;
  price_original?: number;
  currency?: string;
  images?: Array<{ url: string; alt?: string; sort_order?: number }>;
  
  image_url?: string | null;
  main_image_url?: string | null;
  gallery?: string[] | null;
  specs?: Record<string, unknown>;
  status?: ProductStatus;  // 鍏煎锛氫細鏄犲皠涓?is_active
  is_active?: boolean;
  stock?: number;
}

/**
 * GET /api/admin/products/[id] - 鑾峰彇鍟嗗搧璇︽儏
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    
    // 楠岃瘉绠＄悊鍛樿韩浠?
    const adminResult = await verifyAdminUser(request);
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(
        errorResponse('UNAUTHORIZED', '闇€瑕佺鐞嗗憳鏉冮檺'),
        { status: 401 }
      );
    }

    const supabase = createServiceClient();

    const { data: product, error } = await supabase
      .from('products')
      .select(`
        *,
        category:categories!products_category_id_fkey (id, name, slug, domain),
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
    console.error('products GET API 閿欒:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/products/[id] - 鏇存柊鍟嗗搧
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    
    // 楠岃瘉绠＄悊鍛樿韩浠?
    const adminResult = await verifyAdminUser(request);
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(
        errorResponse('UNAUTHORIZED', '闇€瑕佺鐞嗗憳鏉冮檺'),
        { status: 401 }
      );
    }

    const supabase = createServiceClient();
    const body: UpdateProductRequest = await request.json();
    const errors: Record<string, string> = {};

    // ==========================================
    // 1. 鑾峰彇褰撳墠鍟嗗搧淇℃伅
    // ==========================================
    const { data: currentProduct, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (fetchError || !currentProduct) {
      return NextResponse.json(
        errorResponse('NOT_FOUND', 'Product not found'),
        { status: 404 }
      );
    }

    // 鍚堝苟褰撳墠鏁版嵁鍜屾洿鏂版暟鎹?
    const normalizeImageUrl = (value: unknown): string => {
      if (typeof value === 'string') return value.trim();
      if (value && typeof value === 'object' && 'url' in value) {
        const maybe = (value as { url?: unknown }).url;
        return typeof maybe === 'string' ? maybe.trim() : '';
      }
      return '';
    };
    const buildImagesFromLegacyFields = (): Array<{ url: string; alt?: string; sort_order?: number }> | undefined => {
      const urls = [
        body.main_image_url,
        body.image_url,
        ...(Array.isArray(body.gallery) ? body.gallery : []),
      ]
        .map((v) => normalizeImageUrl(v))
        .filter(Boolean)
        .filter((url, index, arr) => arr.indexOf(url) === index);

      if (urls.length === 0) return undefined;
      const altText = body.name?.trim() || currentProduct.name || '商品图片';
      return urls.map((url, index) => ({ url, alt: altText, sort_order: index }));
    };
    const normalizedImages =
      body.images !== undefined
        ? body.images
        : buildImagesFromLegacyFields();

    const finalDomain = body.domain || currentProduct.domain;
    const finalTypeCode = body.type_code || currentProduct.type_code;
    const finalCategoryId = body.category_id || currentProduct.category_id;
    const finalIsActive = body.is_active !== undefined
      ? body.is_active
      : (body.status !== undefined ? body.status === 'active' : currentProduct.is_active);
    const finalSpecs = body.specs !== undefined ? body.specs : currentProduct.specs;
    const finalImages = normalizedImages !== undefined ? normalizedImages : currentProduct.images;
    const finalPriceCurrent = body.price_current !== undefined ? body.price_current : currentProduct.price_current;

    // ==========================================
    // 2. 鍩虹瀛楁楠岃瘉
    // ==========================================
    
    // name 楠岃瘉锛堝鏋滄彁渚涳級
    if (body.name !== undefined && (!body.name || !body.name.trim())) {
      errors['name'] = '鍟嗗搧鍚嶇О涓嶈兘涓虹┖';
    }

    // domain 楠岃瘉锛堝鏋滄彁渚涳級
    if (body.domain !== undefined && !isValidDomain(body.domain)) {
      errors['domain'] = 'domain 蹇呴』鏄?parts/builds/peripherals';
    }

    // status 楠岃瘉锛堝鏋滄彁渚涳紝鍏煎鏃у墠绔級
    if (body.status !== undefined && !isValidStatus(body.status)) {
      errors['status'] = 'status 蹇呴』鏄?draft/active/archived';
    }
    if (body.is_active !== undefined && typeof body.is_active !== 'boolean') {
      errors['is_active'] = 'is_active must be a boolean';
    }

    // 濡傛灉鍩虹楠岃瘉澶辫触锛岀洿鎺ヨ繑鍥?
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', errors),
        { status: 400 }
      );
    }

    // ==========================================
    // 3. type_code 瀛樺湪鎬у拰 domain 涓€鑷存€ч獙璇?
    // ==========================================
    if (finalTypeCode) {
      const { data: productType, error: typeError } = await supabase
        .from('product_types')
        .select('code, domain, specs_schema, is_active')
        .eq('code', finalTypeCode)
        .single();

      if (typeError || !productType) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            type_code: `type_code "${finalTypeCode}" does not exist`
          }),
          { status: 400 }
        );
      }

      if (!productType.is_active) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            type_code: `type_code "${finalTypeCode}" 宸茶绂佺敤`
          }),
          { status: 400 }
        );
      }

      if (productType.domain !== finalDomain) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            domain: `domain 涓嶅尮閰? 鍟嗗搧 domain (${finalDomain}) != type domain (${productType.domain})`
          }),
          { status: 400 }
        );
      }

      // specs 鏍￠獙
      if (body.specs !== undefined || body.type_code !== undefined) {
        const specsSchema = productType.specs_schema as SpecsSchema;
        const specsValidation = validateSpecs(finalSpecs as Record<string, unknown>, specsSchema);
        
        if (!specsValidation.valid) {
          return NextResponse.json(
            errorResponse('VALIDATION_ERROR', 'specs 鏍￠獙澶辫触', specsValidation.errors),
            { status: 400 }
          );
        }
      }
    }

    // ==========================================
    // 4. category_id 瀛樺湪鎬у拰 domain 涓€鑷存€ч獙璇?
    // ==========================================
    if (finalCategoryId) {
      const { data: category, error: catError } = await supabase
        .from('categories')
        .select('id, domain, is_active')
        .eq('id', finalCategoryId)
        .single();

      if (catError || !category) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            category_id: `category_id "${finalCategoryId}" does not exist`
          }),
          { status: 400 }
        );
      }

      if (!category.is_active) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            category_id: `鍒嗙被 "${finalCategoryId}" 宸茶绂佺敤`
          }),
          { status: 400 }
        );
      }

      if (category.domain !== finalDomain) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            category_id: `domain 涓嶅尮閰? 鍟嗗搧 domain (${finalDomain}) != 鍒嗙被 domain (${category.domain})`
          }),
          { status: 400 }
        );
      }
    }

    // ==========================================
    // 5. 涓婃灦瑙勫垯鏍￠獙锛坕s_active = true 鏃讹級
    // ==========================================
    if (finalIsActive) {
      const hasGalleryImages =
        Array.isArray(finalImages) &&
        finalImages.some((img: any) => !!img?.url && String(img.url).trim().length > 0)
      const hasLegacyImage =
        !!body.main_image_url ||
        !!body.image_url ||
        !!currentProduct.main_image_url ||
        !!currentProduct.image_url ||
        (Array.isArray(currentProduct.images) &&
          currentProduct.images.some((img: any) => !!img?.url && String(img.url).trim().length > 0))
      const hasAnyImage = hasGalleryImages || hasLegacyImage

      if (!finalPriceCurrent || finalPriceCurrent <= 0) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            status: '上架商品必须设置有效价格',
          }),
          { status: 400 }
        );
      }
      if (!hasAnyImage) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', '璇锋眰鍙傛暟楠岃瘉澶辫触', {
            images: '上架商品至少需要一张图片',
          }),
          { status: 400 }
        );
      }
    }

    // ==========================================
    // 6. 鏋勫缓鏇存柊鏁版嵁
    // ==========================================
    const updateData: Record<string, unknown> = {};
    
    if (body.name !== undefined) {
      const nameFields = await buildBilingualText({
        zhText: body.name?.trim() || '',
        manualEnText: body.name_en?.trim() || '',
      });
      updateData.name = nameFields.zhText;
      updateData.name_zh = nameFields.zhText;
      if (body.name_en !== undefined || currentProduct.name_en_manual !== true) {
        updateData.name_en = nameFields.enText;
        updateData.name_en_manual = nameFields.enManual;
      }
    } else if (body.name_en !== undefined && body.name_en.trim()) {
      updateData.name_en = body.name_en.trim();
      updateData.name_en_manual = true;
    }
    if (body.subtitle !== undefined) {
      const subtitleFields = await buildBilingualText({
        zhText: body.subtitle?.trim() || '',
        manualEnText: body.subtitle_en?.trim() || '',
      });
      updateData.subtitle = subtitleFields.zhText;
      updateData.subtitle_zh = subtitleFields.zhText;
      if (body.subtitle_en !== undefined || currentProduct.subtitle_en_manual !== true) {
        updateData.subtitle_en = subtitleFields.enText;
        updateData.subtitle_en_manual = subtitleFields.enManual;
      }
    } else if (body.subtitle_en !== undefined && body.subtitle_en.trim()) {
      updateData.subtitle_en = body.subtitle_en.trim();
      updateData.subtitle_en_manual = true;
    }
    if (body.description !== undefined) {
      const descriptionFields = await buildBilingualText({
        zhText: body.description?.trim() || '',
        manualEnText: body.description_en?.trim() || '',
      });
      updateData.description = descriptionFields.zhText;
      updateData.description_zh = descriptionFields.zhText;
      if (body.description_en !== undefined || currentProduct.description_en_manual !== true) {
        updateData.description_en = descriptionFields.enText;
        updateData.description_en_manual = descriptionFields.enManual;
      }
    } else if (body.description_en !== undefined && body.description_en.trim()) {
      updateData.description_en = body.description_en.trim();
      updateData.description_en_manual = true;
    }
    if (body.domain !== undefined) updateData.domain = body.domain;
    if (body.type_code !== undefined) updateData.type_code = body.type_code;
    if (body.category_id !== undefined) updateData.category_id = body.category_id;
    if (body.brand !== undefined) updateData.brand = body.brand?.trim() || null;
    if (body.price_current !== undefined) updateData.price_current = body.price_current;
    if (body.price_original !== undefined) updateData.price_original = body.price_original;
    if (body.currency !== undefined) updateData.currency = body.currency;
    if (normalizedImages !== undefined) {
      updateData.images = normalizedImages;
      // 兼容旧字段 image_url/main_image_url
      updateData.image_url = normalizedImages.length > 0 ? normalizedImages[0].url : null;
      updateData.main_image_url = normalizedImages.length > 0 ? normalizedImages[0].url : null;
      updateData.gallery = normalizedImages.length > 1 ? normalizedImages.slice(1).map((img) => img.url) : [];
    }
    if (body.image_url !== undefined && normalizedImages === undefined) updateData.image_url = body.image_url || null;
    if (body.main_image_url !== undefined && normalizedImages === undefined) updateData.main_image_url = body.main_image_url || null;
    if (body.gallery !== undefined && normalizedImages === undefined) updateData.gallery = Array.isArray(body.gallery) ? body.gallery : [];
    if (body.specs !== undefined) updateData.specs = body.specs;
    if (body.is_active !== undefined) updateData.is_active = body.is_active;
    else if (body.status !== undefined) updateData.is_active = body.status === 'active';
    if (body.stock !== undefined) updateData.stock = body.stock;

    // 濡傛灉娌℃湁闇€瑕佹洿鏂扮殑瀛楁
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(successResponse(currentProduct));
    }

    // ==========================================
    // 7. 鎵ц鏇存柊
    // ==========================================
    const { data: product, error: updateError } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', productId)
      .select(`
        *,
        category:categories!products_category_id_fkey (id, name, slug, domain)
      `)
      .single();

    if (updateError) {
      console.error('鏇存柊鍟嗗搧澶辫触:', updateError);
      
      // 瑙ｆ瀽瑙﹀彂鍣ㄩ敊璇?
      if (updateError.message.includes('Domain mismatch')) {
        return NextResponse.json(
          errorResponse('VALIDATION_ERROR', updateError.message),
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        errorResponse('DB_ERROR', `鏇存柊鍟嗗搧澶辫触: ${updateError.message}`),
        { status: 500 }
      );
    }

    console.log('鍟嗗搧鏇存柊鎴愬姛:', product.id, product.name);

    return NextResponse.json(successResponse(product));
  } catch (error) {
    console.error('products PUT API 閿欒:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/products/[id] - 鍒犻櫎鍟嗗搧
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    
    // 楠岃瘉绠＄悊鍛樿韩浠?
    const adminResult = await verifyAdminUser(request);
    if (!adminResult || !adminResult.isAdmin) {
      return NextResponse.json(
        errorResponse('UNAUTHORIZED', '闇€瑕佺鐞嗗憳鏉冮檺'),
        { status: 401 }
      );
    }

    const supabase = createServiceClient();

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (error) {
      console.error('鍒犻櫎鍟嗗搧澶辫触:', error);
      return NextResponse.json(
        errorResponse('DB_ERROR', `鍒犻櫎鍟嗗搧澶辫触: ${error.message}`),
        { status: 500 }
      );
    }

    return NextResponse.json(successResponse({ deleted: true }));
  } catch (error) {
    console.error('products DELETE API 閿欒:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}

// 淇濈暀 PATCH 鏂规硶鐢ㄤ簬鍏煎鏃т唬鐮?
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PUT(request, context);
}


