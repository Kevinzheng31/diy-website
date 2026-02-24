// 分类相关的类型定义

/**
 * 产品域类型
 * - part: 电脑配件（CPU、主板、显卡等）
 * - build: 整机配置（入门级、主流级、高端级、旗舰级）
 * - peripheral: 外设设备（鼠标、键盘、显示器等）
 */
export type ProductDomain = 'part' | 'build' | 'peripheral'

/**
 * 产品域配置
 */
export const PRODUCT_DOMAINS: Record<ProductDomain, { label: string; description: string }> = {
  part: { label: '电脑配件', description: 'CPU、主板、显卡、内存、存储等' },
  build: { label: '整机配置', description: '入门级、主流级、高端级、旗舰级整机' },
  peripheral: { label: '外设设备', description: '鼠标、键盘、显示器、耳机等' }
}

/**
 * 分类数据结构（数据库字段，snake_case）
 * P1-1 修复：字段名统一为 sort_order（数据库真实字段）
 */
export interface Category {
  id: string
  name: string
  slug: string
  domain?: ProductDomain | null
  sort_order?: number | null  // P1-1: 修复字段名 order_index → sort_order
  image_url?: string | null
  icon_url?: string | null
  created_at?: string | null
  updated_at?: string | null
}

/**
 * 按域分组的分类数据
 */
export interface CategoriesByDomain {
  part: Category[]
  build: Category[]
  peripheral: Category[]
}

/**
 * 创建/更新分类的请求数据
 * P1-1 修复：字段名统一为 sort_order
 */
export interface CreateCategoryInput {
  name: string
  slug: string
  domain?: ProductDomain
  sort_order?: number  // P1-1: 修复字段名 order_index → sort_order
  image_url?: string
  icon_url?: string
}

export interface UpdateCategoryInput extends Partial<CreateCategoryInput> {
  id: string
}

// 注意：getCategoryImage 函数已移至 utils/getCategoryImage.ts
// 这里保留类型定义，实际使用请从 utils/getCategoryImage 导入

