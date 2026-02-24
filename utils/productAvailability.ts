/**
 * 商品可售性判断工具函数
 * 
 * P0 统一规则：
 * - 数据库状态枚举：draft / active / archived
 * - 派生状态（内部）：ON_SALE / OFF_SALE（用于 UI 展示层）
 * - 库存 = 0 时，强制下架（显示为 OFF_SALE）
 * - 库存 > 0 时，不自动上架，需管理员手动操作
 * - 可售条件：status = 'active' AND stock > 0
 */

import type { NormalizedProduct } from '@/types/product'

/**
 * 商品状态枚举（数据库层）
 * P0 统一：draft / active / archived
 */
export type ProductStatus = 'draft' | 'active' | 'archived'

/**
 * 商品派生状态类型（统一状态模型）
 * 只允许两个值：ON_SALE（上架可售）、OFF_SALE（下架不可售）
 */
export type DerivedStatus = 'ON_SALE' | 'OFF_SALE'

/**
 * 商品可售状态类型（向后兼容，保留）
 * @deprecated 请使用 DerivedStatus 和 getDerivedStatus
 */
export type ProductAvailabilityStatus = 'on_sale' | 'sold_out' | 'manually_disabled'

/**
 * 计算商品的派生状态（统一状态模型，唯一计算来源）
 * 
 * P0 规则（必须严格遵循）：
 * - 库存 = 0 → 强制返回 'OFF_SALE'（库存拥有强制下架权）
 * - status = 'active' 或 'ON_SALE' → 返回 'ON_SALE'（可售）
 * - 其他值（draft / archived / OFF_SALE / null）→ 返回 'OFF_SALE'
 * 
 * 兼容性说明：
 * - products 表使用 P0 枚举：draft / active / archived
 * - super_deal_products 表仍使用旧枚举：ON_SALE / OFF_SALE
 * - 此函数同时支持两种枚举，确保全站兼容
 * 
 * 关键约束：
 * - 库存只有【强制下架权】，没有【自动上架权】
 * - 前端只做展示，不做业务判断
 * 
 * @param product 商品对象（必须包含 status 和 stock 字段）
 * @returns 派生状态：'ON_SALE' 或 'OFF_SALE'
 */
export function getDerivedStatus(product: {
  status?: string | null
  is_active?: boolean | null
  stock?: number | null
  scheduled_at?: string | null  // 保留参数兼容性，但不再使用
}): DerivedStatus {
  const stock = product.stock ?? 0
  // 优先用 is_active（products 表统一字段），否则用 status
  const effectiveActive =
    product.is_active !== undefined && product.is_active !== null
      ? !!product.is_active
      : (product.status === 'active' || product.status === 'ON_SALE')

  // 规则1：库存 = 0 → 强制下架（库存拥有强制下架权）
  if (stock <= 0) {
    return 'OFF_SALE'
  }

  // 规则2：上架且库存 > 0 → ON_SALE
  if (effectiveActive) {
    return 'ON_SALE'
  }

  return 'OFF_SALE'
}

/**
 * 判断商品是否可售
 * 规则：derived_status = 'ON_SALE'
 * 
 * @param product 商品对象（必须包含 status 和 stock 字段，或包含 derived_status）
 * @returns true 表示可售，false 表示不可售
 */
export function isProductAvailable(product: {
  status?: string | null
  is_active?: boolean | null
  stock?: number | null
  derived_status?: DerivedStatus
  scheduled_at?: string | null
}): boolean {
  // 优先使用 derived_status（如果已计算）
  if (product.derived_status !== undefined) {
    return product.derived_status === 'ON_SALE'
  }
  
  // 如果没有 derived_status，则计算
  return getDerivedStatus(product) === 'ON_SALE'
}

/**
 * 计算商品的语义化可售状态（向后兼容，保留）
 * @deprecated 请使用 getDerivedStatus
 */
export function getProductAvailabilityStatus(product: {
  status?: string | null
  stock?: number | null
}): ProductAvailabilityStatus {
  const derivedStatus = getDerivedStatus(product)
  
  // 映射到旧的状态类型
  switch (derivedStatus) {
    case 'ON_SALE':
      return 'on_sale'
    case 'OFF_SALE':
      return 'manually_disabled'
    default:
      return 'manually_disabled'
  }
}

/**
 * 获取派生状态的显示文本（中文）
 * 统一使用此函数显示状态
 * 
 * MVP 稳定性修复：只有两种状态
 * - ON_SALE: 上架
 * - OFF_SALE: 下架
 * 
 * @param status 派生状态
 * @param scheduledAt 保留参数兼容性，但不再使用
 * @returns 中文显示文本
 */
export function getDerivedStatusText(status: DerivedStatus, scheduledAt?: string | null): string {
  switch (status) {
    case 'ON_SALE':
      return '上架'
    case 'OFF_SALE':
      return '下架'
    default:
      return '下架'  // 未知状态视为下架
  }
}

/**
 * 获取商品可售状态的显示文本（中文）（向后兼容）
 * @deprecated 请使用 getDerivedStatusText
 */
export function getProductAvailabilityStatusText(status: ProductAvailabilityStatus): string {
  switch (status) {
    case 'on_sale':
      return '上架中（可售）'
    case 'sold_out':
      return '已售罄（自动下架）'
    case 'manually_disabled':
      return '已下架（管理员）'
    default:
      return '未知状态'
  }
}

/**
 * 获取派生状态的显示颜色类名（Tailwind CSS）
 * 统一使用此函数显示状态颜色
 * 
 * MVP 稳定性修复：只有两种状态颜色
 * - ON_SALE: 绿色（可售）
 * - OFF_SALE: 灰色（不可售）
 * 
 * @param status 派生状态
 * @returns Tailwind CSS 颜色类名
 */
export function getDerivedStatusColor(status: DerivedStatus): string {
  switch (status) {
    case 'ON_SALE':
      return 'bg-green-100 text-green-800'
    case 'OFF_SALE':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

/**
 * 获取商品可售状态的显示颜色类名（Tailwind CSS）（向后兼容）
 * @deprecated 请使用 getDerivedStatusColor
 */
export function getProductAvailabilityStatusColor(status: ProductAvailabilityStatus): string {
  switch (status) {
    case 'on_sale':
      return 'bg-green-100 text-green-800'
    case 'sold_out':
      return 'bg-orange-100 text-orange-800'
    case 'manually_disabled':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

/**
 * 过滤可售商品
 * 
 * @param products 商品数组
 * @returns 可售商品数组
 */
export function filterAvailableProducts<T extends { status?: string | null; stock?: number | null }>(
  products: T[]
): T[] {
  return products.filter(isProductAvailable)
}

/**
 * 获取商品可售状态文本
 * 
 * @param product 商品对象
 * @returns 状态文本
 */
export function getProductAvailabilityText(product: {
  status?: string | null
  stock?: number | null
}): string {
  if (!isProductAvailable(product)) {
    return '缺货'
  }
  
  const stock = product.stock || 0
  if (stock > 10) {
    return `现货 ${stock} 件`
  } else if (stock > 0) {
    return `仅剩 ${stock} 件`
  } else {
    return '缺货'
  }
}

/**
 * 获取商品可售状态颜色类名
 * 
 * @param product 商品对象
 * @returns Tailwind CSS 颜色类名
 */
export function getProductAvailabilityColor(product: {
  status?: string | null
  stock?: number | null
}): string {
  if (!isProductAvailable(product)) {
    return 'text-red-600'
  }
  
  const stock = product.stock || 0
  if (stock > 10) {
    return 'text-green-600'
  } else if (stock > 0) {
    return 'text-orange-600'
  } else {
    return 'text-red-600'
  }
}

