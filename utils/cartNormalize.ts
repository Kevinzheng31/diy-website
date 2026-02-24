// 购物车数据规范化工具
// 用于自动修复和预防购物车数据错误

import { CartItem, ItemDisplaySnapshot } from '@/store/cartStore'

/**
 * 规范化购物车数据（统一SKU抽象）
 * 
 * 功能：
 * 1. 兼容旧结构，自动迁移到新结构
 * 2. 过滤非法条目（无效 sku_id、quantity <= 0、price_each <= 0、display.name 为空）
 * 3. 合并重复商品（相同 sku_type + sku_id 合并为一个，quantity 累加）
 * 4. 保证数据结构完整（必须有 display.name）
 * 
 * @param rawItems 原始购物车数据
 * @returns 规范化后的购物车数据
 */
export function normalizeCartItems(rawItems: any[]): CartItem[] {
  // 1. 兼容旧结构并迁移到新结构
  const migratedItems: any[] = rawItems.map((item) => {
    // 如果已经是新结构（有sku_type和sku_id），直接返回
    if (item.sku_type && item.sku_id !== undefined) {
      return item
    }
    
    // 旧结构迁移：从id和price字段迁移到新结构
    // 假设旧数据都是product类型（向后兼容）
    if (item.id !== undefined) {
      const migrated: any = {
        sku_type: 'product',  // 默认假设是product
        sku_id: item.id,
        quantity: item.quantity || 1,
        price_each: item.price || item.price_each || 0,
        display: item.display || {
          name: `商品 ID: ${item.id}`,  // 临时占位名称（会在此后的校验中被过滤）
          image_url: item.image_url,
          specs: item.specs,
          source_label: item.source_label
        }
      }
      if (item.original_price !== undefined) {
        migrated.original_price = item.original_price
      }
      // 保留向后兼容字段
      migrated.id = item.id
      migrated.price = item.price || item.price_each
      return migrated
    }
    
    // 如果既没有新结构也没有旧结构，返回原数据（会在后续校验中被过滤）
    return item
  })

  // 2. 过滤非法条目
  const validItems = migratedItems.filter((item) => {
    // 必须是对象
    if (typeof item !== 'object' || item === null) {
      return false
    }

    // 必须有 sku_type，且是有效值
    if (!item.sku_type || !['product', 'super_deal', 'build', 'custom_build'].includes(item.sku_type)) {
      console.error('[CartNormalize] Invalid sku_type:', item.sku_type, 'for item:', item)
      return false
    }

    // 必须有 sku_id，且是字符串或数字
    // 字符串必须非空，数字必须是正整数
    if (typeof item.sku_id === 'string') {
      if (item.sku_id.trim() === '') {
        console.error('[CartNormalize] Empty sku_id for item:', item)
        return false
      }
    } else if (typeof item.sku_id === 'number') {
      if (!Number.isInteger(item.sku_id) || item.sku_id <= 0) {
        console.error('[CartNormalize] Invalid sku_id (number):', item.sku_id, 'for item:', item)
        return false
      }
    } else {
      console.error('[CartNormalize] Invalid sku_id type:', typeof item.sku_id, 'for item:', item)
      return false
    }

    // 必须有 quantity，且是正整数
    if (
      typeof item.quantity !== 'number' ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      console.error('[CartNormalize] Invalid quantity:', item.quantity, 'for item:', item)
      return false
    }

    // 必须有 price_each，且是正数（必须 > 0）
    if (
      typeof item.price_each !== 'number' ||
      !Number.isFinite(item.price_each) ||
      item.price_each <= 0
    ) {
      console.error('[CartNormalize] Invalid price_each:', item.price_each, 'for item:', item)
      return false
    }

    // 必须有 display，且 display.name 必须非空
    if (!item.display || typeof item.display !== 'object') {
      console.error('[CartNormalize] Missing or invalid display for item:', item)
      return false
    }
    
    if (!item.display.name || typeof item.display.name !== 'string' || item.display.name.trim() === '') {
      console.error('[CartNormalize] Missing or empty display.name for item:', item)
      console.error('[CartNormalize] 数据不完整，请删除该项重新加入。来源:', item.sku_type, 'ID:', item.sku_id)
      return false  // 不允许静默为 product_id，必须显示错误并阻止结算
    }

    return true
  })

  // 3. 合并重复商品（以 sku_type + sku_id 作为唯一标识）
  const itemMap = new Map<string, CartItem>()

  for (const item of validItems) {
    const key = `${item.sku_type}:${String(item.sku_id)}`
    const existingItem = itemMap.get(key)

    if (existingItem) {
      // 如果已存在，合并 quantity（保持原有价格快照和展示快照）
      existingItem.quantity += item.quantity
    } else {
      // 如果不存在，添加新项（使用传入的价格快照和展示快照）
      itemMap.set(key, {
        sku_type: item.sku_type,
        sku_id: item.sku_id,
        quantity: item.quantity,
        price_each: item.price_each,
        original_price: item.original_price,
        // 保留 selected 字段（重要：不丢失用户的勾选状态）
        selected: item.selected,
        display: {
          name: item.display.name.trim(),
          image_url: item.display.image_url,
          specs: item.display.specs,
          source_label: item.display.source_label
        },
        // 保留向后兼容字段（如果有）
        id: item.id,
        price: item.price || item.price_each
      } as CartItem)
    }
  }

  // 4. 转换为数组并返回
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

