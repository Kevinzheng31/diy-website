// 购物车数据规范化工具
// 用于自动修复和预防购物车数据错误

import { CartItem } from '@/store/cartStore'

/**
 * 规范化购物车数据
 * 
 * 功能：
 * 1. 过滤非法条目（无效 id、quantity <= 0）
 * 2. 合并重复商品（相同 id 合并为一个，quantity 累加）
 * 3. 保证数据结构完整
 * 
 * @param rawItems 原始购物车数据
 * @returns 规范化后的购物车数据
 */
export function normalizeCartItems(rawItems: any[]): CartItem[] {
  // 1. 过滤非法条目
  const validItems = rawItems.filter((item) => {
    // 必须是对象
    if (typeof item !== 'object' || item === null) {
      return false
    }

    // 必须有 id，且是字符串或数字
    // 字符串必须非空，数字必须是正整数
    if (typeof item.id === 'string') {
      if (item.id.trim() === '') {
        return false
      }
    } else if (typeof item.id === 'number') {
      if (!Number.isInteger(item.id) || item.id <= 0) {
        return false
      }
    } else {
      return false
    }

    // 必须有 quantity，且是正整数
    if (
      typeof item.quantity !== 'number' ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      return false
    }

    return true
  })

  // 2. 合并重复商品（以 id 作为唯一标识，使用字符串键）
  const itemMap = new Map<string, CartItem>()

  for (const item of validItems) {
    const idKey = String(item.id)
    const existingItem = itemMap.get(idKey)

    if (existingItem) {
      // 如果已存在，合并 quantity
      existingItem.quantity += item.quantity
    } else {
      // 如果不存在，添加新项
      itemMap.set(idKey, {
        id: item.id,  // 保留原始类型（字符串或数字）
        quantity: item.quantity
      })
    }
  }

  // 3. 转换为数组并返回
  return Array.from(itemMap.values())
}

/**
 * 计算购物车商品总数（所有商品的 quantity 之和）
 */
export function calculateTotalQuantity(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0)
}

/**
 * 计算购物车商品种类数（不同 id 的数量）
 */
export function calculateItemTypes(items: CartItem[]): number {
  return items.length
}

