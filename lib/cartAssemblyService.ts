/**
 * 购物车组装服务检测
 * - 满足：购物车包含完整 DIY 配件（CPU/GPU/RAM/硬盘/主板/电源/机箱）或任意整机方案（入门/主流/高端/旗舰）
 */

import type { CartItem } from '@/store/cartStore'
import { isBuildCartId, isCustomBuildCartId } from '@/utils/buildCartMapping'
import { getCustomBuild } from '@/utils/customBuildStorage'

const DIY_PART_KEYS = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'case'] as const

/** 判断自定义装机是否包含完整 7 类配件 */
function isFullDiyCustomBuild(cartItem: CartItem): boolean {
  if (cartItem.sku_type !== 'custom_build' || !isCustomBuildCartId(cartItem.sku_id)) return false
  const id = typeof cartItem.sku_id === 'number' ? cartItem.sku_id : null
  if (id == null) return false
  const custom = getCustomBuild(id)
  if (!custom?.parts) return false
  const parts = custom.parts
  return DIY_PART_KEYS.every(key => parts[key] != null)
}

/** 判断是否为整机方案（入门/主流/高端/旗舰） */
function isPresetBuild(cartItem: CartItem): boolean {
  return cartItem.sku_type === 'build' && isBuildCartId(cartItem.sku_id)
}

/**
 * 购物车是否满足展示“组装服务”的条件：
 * - 包含完整 DIY 配件（custom_build 且 7 类配件齐全）
 * - 或包含任意整机方案（build）
 */
export function cartQualifiesForAssemblyService(items: CartItem[]): boolean {
  return items.some(item => isFullDiyCustomBuild(item) || isPresetBuild(item))
}
