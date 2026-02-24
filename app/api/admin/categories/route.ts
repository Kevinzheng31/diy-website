/**
 * 管理员 API: 分类管理
 * GET /api/admin/categories?domain= - 获取指定 domain 的分类树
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

// 分类类型
interface Category {
  id: string;
  name: string;
  slug: string;
  domain: string;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  children?: Category[];
}

// 构建分类树
function buildCategoryTree(categories: Category[]): Category[] {
  const categoryMap = new Map<string, Category>();
  const roots: Category[] = [];

  // 第一遍：创建所有分类的映射
  for (const cat of categories) {
    categoryMap.set(cat.id, { ...cat, children: [] });
  }

  // 第二遍：构建树结构
  for (const cat of categories) {
    const node = categoryMap.get(cat.id)!;
    if (cat.parent_id && categoryMap.has(cat.parent_id)) {
      const parent = categoryMap.get(cat.parent_id)!;
      parent.children = parent.children || [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  // 按 sort_order 排序
  const sortCategories = (cats: Category[]) => {
    cats.sort((a, b) => a.sort_order - b.sort_order);
    for (const cat of cats) {
      if (cat.children && cat.children.length > 0) {
        sortCategories(cat.children);
      }
    }
  };
  sortCategories(roots);

  return roots;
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
    const flat = searchParams.get('flat') === 'true'; // 是否返回扁平列表

    // 构建查询
    let query = supabase
      .from('categories')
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

    // 是否只返回启用的分类
    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      console.error('获取分类失败:', error);
      return NextResponse.json(
        errorResponse('DB_ERROR', '获取分类失败'),
        { status: 500 }
      );
    }

    // 返回扁平列表或树结构
    const result = flat ? (data || []) : buildCategoryTree(data || []);
    
    return NextResponse.json(successResponse(result));
  } catch (error) {
    console.error('categories API 错误:', error);
    return NextResponse.json(
      errorResponse('SERVER_ERROR', '服务器内部错误'),
      { status: 500 }
    );
  }
}
