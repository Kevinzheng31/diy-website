'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { normalizeCartItems } from '@/utils/cartNormalize'
import { supabase } from '@/lib/supabaseClient'

// 商品展示快照（用于购物车、结算、订单展示）
export interface ItemDisplaySnapshot {
  name: string  // 商品名称（必须）
  image_url?: string  // 商品图片
  specs?: any  // 规格信息
  source_label?: string  // 来源标签（如"超级特惠"）
}

// 购物车项数据结构（统一SKU抽象）
export interface CartItem {
  // SKU标识（必须）
  sku_type: 'product' | 'super_deal' | 'build' | 'custom_build'  // SKU类型
  sku_id: string | number  // SKU ID（支持字符串 UUID 和数字）
  
  // 交易快照（必须）
  quantity: number  // 数量（必须 >= 1）
  price_each: number  // 单价快照（最终成交价，必须 > 0）
  original_price?: number  // 原价（可选，展示用）
  
  // 选中状态（用于结算）
  selected: boolean  // 是否选中参与结算（默认 true）
  
  // 展示快照（必须存在）
  display: ItemDisplaySnapshot  // 展示信息快照（必须存在，且display.name必须非空）
  
  // 向后兼容字段（已废弃，但保留以兼容旧数据）
  id?: string | number  // 向后兼容：旧版本的id字段
  price?: number  // 向后兼容：旧版本的price字段
}

// 购物车状态接口
interface CartState {
  items: CartItem[]
  isHydrated: boolean
  addToCart: (
    skuType: 'product' | 'super_deal' | 'build' | 'custom_build',
    skuId: string | number,
    priceEach: number,
    display: ItemDisplaySnapshot,
    originalPrice?: number
  ) => void
  removeFromCart: (skuId: string | number) => void
  updateQuantity: (skuId: string | number, quantity: number) => void
  toggleSelected: (skuId: string | number) => void  // 切换选中状态
  selectAll: (selected: boolean) => void  // 全选/取消全选
  clearCart: () => void
  getTotal: () => number
  getItemCount: () => number
  getSelectedItems: () => CartItem[]  // 获取选中的商品
  getSelectedTotal: () => number  // 获取选中商品的总价
  getSelectedCount: () => number  // 获取选中商品的数量
}

// localStorage 键名
const CART_STORAGE_KEY = 'diy-website-cart'

// 规范化购物车数据（使用统一的规范化函数）
function normalizeAndValidateCartItems(data: any): CartItem[] {
  // 如果不是数组，返回空数组
  if (!Array.isArray(data)) {
    return []
  }

  // 使用规范化函数处理数据
  const normalized = normalizeCartItems(data)
  
  // 确保每个商品都有 selected 字段（向后兼容旧数据）
  return normalized.map(item => ({
    ...item,
    selected: item.selected !== undefined ? item.selected : true  // 旧数据默认选中
  }))
}

// 创建 Context
const CartContext = createContext<CartState | undefined>(undefined)

// CartProvider 组件
export function CartProvider({ children }: { children: ReactNode }) {
  // 初始状态为空数组（避免 SSR 不匹配）
  const [items, setItems] = useState<CartItem[]>([])
  const [isHydrated, setIsHydrated] = useState(false)

  // 初始化：从 localStorage 读取数据（仅在客户端）
  useEffect(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY)
      if (stored) {
        const parsedItems = JSON.parse(stored) as CartItem[]
        // 使用规范化函数处理数据（自动修复和合并重复）
        const normalizedItems = normalizeAndValidateCartItems(parsedItems)
        
        // 如果规范化后数据发生变化，说明有修复，记录日志
        if (normalizedItems.length !== parsedItems.length) {
          console.log('Cart data normalized:', {
            original: parsedItems.length,
            normalized: normalizedItems.length
          })
        }
        
        setItems(normalizedItems)
      }
    } catch (error) {
      console.error('Failed to load cart from localStorage:', error)
      // 如果解析失败，清除可能损坏的数据
      try {
        localStorage.removeItem(CART_STORAGE_KEY)
      } catch (e) {
        // 忽略清除失败的错误
      }
    } finally {
      setIsHydrated(true)
    }
  }, [])

  // 同步到 localStorage（当 items 变化时）
  useEffect(() => {
    if (isHydrated) {
      try {
        // 保存前规范化确保数据一致性
        const normalizedItems = normalizeCartItems(items)
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(normalizedItems))
      } catch (error) {
        console.error('Failed to save cart to localStorage:', error)
      }
    }
  }, [items, isHydrated])

  // 监听 Supabase auth 状态变化，在退出登录时清空购物车
  // 这是防止跨账号购物车数据残留的关键逻辑
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('[CartStore] Auth state changed:', event)
      
      if (event === 'SIGNED_OUT') {
        console.log('[CartStore] 用户已退出登录，清空购物车')
        // 1. 清空内存中的购物车状态
        setItems([])
        // 2. 立即清除 localStorage 中的购物车数据（确保彻底清除）
        try {
          localStorage.removeItem(CART_STORAGE_KEY)
          console.log('[CartStore] 已清除 localStorage 购物车数据')
        } catch (error) {
          console.error('[CartStore] 清除 localStorage 失败:', error)
        }
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  // 添加商品到购物车（统一SKU抽象）
  const addToCart = (
    skuType: 'product' | 'super_deal' | 'build' | 'custom_build',
    skuId: string | number,
    priceEach: number,
    display: ItemDisplaySnapshot,
    originalPrice?: number
  ) => {
    // 验证价格（必须 > 0）
    if (!priceEach || priceEach <= 0 || !Number.isFinite(priceEach)) {
      console.error('[Cart] Invalid price_each:', priceEach, 'for SKU:', skuId)
      return
    }
    
    // 验证展示信息（display.name必须非空）
    if (!display || !display.name || typeof display.name !== 'string' || display.name.trim() === '') {
      console.error('[Cart] Invalid display.name:', display, 'for SKU:', skuId)
      return
    }

    setItems((prevItems) => {
      // 先规范化现有数据
      const normalized = normalizeCartItems(prevItems)
      
      // 使用字符串比较，因为 ID 可能是字符串或数字
      // 根据sku_type和sku_id查找现有项
      const existingItem = normalized.find((item) => 
        item.sku_type === skuType && String(item.sku_id) === String(skuId)
      )
      
      if (existingItem) {
        // 如果已存在，数量 +1（保持原有价格快照和展示快照，不更新）
        const updated = normalized.map((item) =>
          item.sku_type === skuType && String(item.sku_id) === String(skuId)
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
        // 再次规范化确保一致性
        return normalizeCartItems(updated)
      } else {
        // 如果不存在，添加新项（使用传入的价格快照和展示快照）
        const newItem: CartItem = {
          sku_type: skuType,
          sku_id: skuId,
          quantity: 1,
          price_each: priceEach,
          selected: true,  // 新加入的商品默认选中
          display: {
            name: display.name.trim(),
            image_url: display.image_url,
            specs: display.specs,
            source_label: display.source_label
          }
        }
        if (originalPrice !== undefined && originalPrice > 0) {
          newItem.original_price = originalPrice
        }
        const updated = [...normalized, newItem]
        // 规范化新数据（确保 selected 字段保留）
        return normalizeAndValidateCartItems(updated)
      }
    })
  }

  // 从购物车删除商品（使用sku_id）
  const removeFromCart = (skuId: string | number) => {
    setItems((prevItems) => {
      // 规范化后删除，使用字符串比较
      const normalized = normalizeCartItems(prevItems)
      return normalized.filter((item) => String(item.sku_id) !== String(skuId))
    })
  }

  // 更新商品数量（使用sku_id）
  const updateQuantity = (skuId: string | number, quantity: number) => {
    if (quantity <= 0) {
      // 如果数量 <= 0，删除该商品
      removeFromCart(skuId)
      return
    }

    setItems((prevItems) => {
      // 规范化后更新，使用字符串比较
      const normalized = normalizeCartItems(prevItems)
      const updated = normalized.map((item) =>
        String(item.sku_id) === String(skuId) ? { ...item, quantity } : item
      )
      // 再次规范化确保一致性
      return normalizeCartItems(updated)
    })
  }

  // 清空购物车
  const clearCart = () => {
    setItems([])
  }

  // 切换商品选中状态
  const toggleSelected = (skuId: string | number) => {
    setItems((prevItems) => {
      const normalized = normalizeAndValidateCartItems(prevItems)
      return normalized.map((item) =>
        String(item.sku_id) === String(skuId)
          ? { ...item, selected: !item.selected }
          : item
      )
    })
  }

  // 全选/取消全选
  const selectAll = (selected: boolean) => {
    setItems((prevItems) => {
      const normalized = normalizeAndValidateCartItems(prevItems)
      return normalized.map((item) => ({ ...item, selected }))
    })
  }

  // 计算总价（需要从 products 数据源获取价格）
  const getTotal = (): number => {
    // 这个方法需要在购物车页面中实现，因为需要访问产品数据
    // 这里先返回 0，实际计算在购物车页面进行
    return 0
  }

  // 获取商品总数（用于 Header 徽标）
  const getItemCount = (): number => {
    return items.reduce((total, item) => total + item.quantity, 0)
  }

  // 获取选中的商品列表
  const getSelectedItems = (): CartItem[] => {
    return items.filter((item) => item.selected)
  }

  // 获取选中商品的总价
  const getSelectedTotal = (): number => {
    return items
      .filter((item) => item.selected)
      .reduce((total, item) => total + item.price_each * item.quantity, 0)
  }

  // 获取选中商品的数量
  const getSelectedCount = (): number => {
    return items
      .filter((item) => item.selected)
      .reduce((total, item) => total + item.quantity, 0)
  }

  const value: CartState = {
    items,
    isHydrated,
    addToCart,
    removeFromCart,
    updateQuantity,
    toggleSelected,
    selectAll,
    clearCart,
    getTotal,
    getItemCount,
    getSelectedItems,
    getSelectedTotal,
    getSelectedCount
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// 自定义 Hook：使用购物车
export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

