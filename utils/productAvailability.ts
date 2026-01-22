/**
 * 商品可售性判断工具函数
 * 统一规则：商品是否可售 = status = 'ON_SALE' AND stock > 0
 */

import type { NormalizedProduct } from '@/types/product'

/**
 * 商品状态枚举（统一状态模型）
 * 与数据库状态字段完全一致
 */
export type ProductStatus = 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'

/**
 * 商品派生状态类型（统一状态模型）
 * 用于前端显示和业务逻辑判断
 */
export type DerivedStatus = 'ON_SALE' | 'SOLD_OUT' | 'OFF_SALE' | 'SCHEDULED'

/**
 * 商品可售状态类型（向后兼容，保留）
 * @deprecated 请使用 DerivedStatus 和 getDerivedStatus
 */
export type ProductAvailabilityStatus = 'on_sale' | 'sold_out' | 'manually_disabled'

/**
 * 计算商品的派生状态（统一状态模型，唯一计算来源）
 * 
 * 规则（必须严格遵循）：
 * - status = 'OFF_SALE'           → 'OFF_SALE' (已下架，前端不可见)
 * - status = 'SOLD_OUT'           → 'SOLD_OUT' (已售罄，前端可见但不可购买)
 * - status = 'SCHEDULED'          → 'SCHEDULED' (定时上架，前端可见但不可购买)
 * - status = 'ON_SALE' AND stock > 0   → 'ON_SALE' (上架中，可购买)
 * - status = 'ON_SALE' AND stock <= 0  → 'SOLD_OUT' (上架但无库存，转为售空)
 * 
 * @param product 商品对象（必须包含 status 和 stock 字段）
 * @returns 派生状态
 */
export function getDerivedStatus(product: {
  status?: string | null
  stock?: number | null
  scheduled_at?: string | null
}): DerivedStatus {
  const status = (product.status as ProductStatus) || 'OFF_SALE'
  const stock = product.stock || 0
  
  // 如果 status 是 'OFF_SALE'，则为已下架
  if (status === 'OFF_SALE') {
    return 'OFF_SALE'
  }
  
  // 如果 status 是 'SCHEDULED'，则为定时上架
  if (status === 'SCHEDULED') {
    return 'SCHEDULED'
  }
  
  // 如果 status 是 'SOLD_OUT'，则为已售罄
  if (status === 'SOLD_OUT') {
    return 'SOLD_OUT'
  }
  
  // 如果 status = 'ON_SALE' 但 stock <= 0，则为已售罄
  if (status === 'ON_SALE' && stock <= 0) {
    return 'SOLD_OUT'
  }
  
  // status = 'ON_SALE' AND stock > 0，则为上架中
  if (status === 'ON_SALE' && stock > 0) {
    return 'ON_SALE'
  }
  
  // 默认返回 OFF_SALE（安全处理）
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
    case 'SOLD_OUT':
      return 'sold_out'
    case 'OFF_SALE':
      return 'manually_disabled'
    case 'SCHEDULED':
      return 'manually_disabled'  // SCHEDULED视为不可售
    default:
      return 'manually_disabled'
  }
}

/**
 * 获取派生状态的显示文本（中文）
 * 统一使用此函数显示状态
 * 
 * @param status 派生状态
 * @param scheduledAt 定时上架时间（可选，仅当status=SCHEDULED时使用）
 * @returns 中文显示文本
 */
export function getDerivedStatusText(status: DerivedStatus, scheduledAt?: string | null): string {
  switch (status) {
    case 'ON_SALE':
      return '上架'
    case 'SOLD_OUT':
      return '售空'
    case 'OFF_SALE':
      return '下架'
    case 'SCHEDULED':
      if (scheduledAt) {
        try {
          const date = new Date(scheduledAt)
          const year = date.getFullYear()
          const month = String(date.getMonth() + 1).padStart(2, '0')
          const day = String(date.getDate()).padStart(2, '0')
          const hours = String(date.getHours()).padStart(2, '0')
          const minutes = String(date.getMinutes()).padStart(2, '0')
          const seconds = String(date.getSeconds()).padStart(2, '0')
          return `即将在 ${year}-${month}-${day} ${hours}:${minutes}:${seconds} 上架`
        } catch {
          return '定时上架'
        }
      }
      return '定时上架'
    default:
      return '未知状态'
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
 * @param status 派生状态
 * @returns Tailwind CSS 颜色类名
 */
export function getDerivedStatusColor(status: DerivedStatus): string {
  switch (status) {
    case 'ON_SALE':
      return 'bg-green-100 text-green-800'
    case 'SOLD_OUT':
      return 'bg-orange-100 text-orange-800'
    case 'OFF_SALE':
      return 'bg-gray-100 text-gray-800'
    case 'SCHEDULED':
      return 'bg-blue-100 text-blue-800'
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

