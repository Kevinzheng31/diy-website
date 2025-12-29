'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { normalizeCartItems } from '@/utils/cartNormalize'

// 购物车项数据结构（最小必要信息）
export interface CartItem {
  id: string | number  // 产品ID（支持字符串 UUID 和数字）
  quantity: number // 数量
}

// 购物车状态接口
interface CartState {
  items: CartItem[]
  isHydrated: boolean
  addToCart: (id: string | number) => void
  removeFromCart: (id: string | number) => void
  updateQuantity: (id: string | number, quantity: number) => void
  clearCart: () => void
  getTotal: () => number
  getItemCount: () => number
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
  return normalizeCartItems(data)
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

  // 添加商品到购物车
  const addToCart = (id: string | number) => {
    setItems((prevItems) => {
      // 先规范化现有数据
      const normalized = normalizeCartItems(prevItems)
      
      // 使用字符串比较，因为 ID 可能是字符串或数字
      const existingItem = normalized.find((item) => String(item.id) === String(id))
      
      if (existingItem) {
        // 如果已存在，数量 +1
        const updated = normalized.map((item) =>
          String(item.id) === String(id) ? { ...item, quantity: item.quantity + 1 } : item
        )
        // 再次规范化确保一致性
        return normalizeCartItems(updated)
      } else {
        // 如果不存在，添加新项
        const updated = [...normalized, { id, quantity: 1 }]
        // 规范化新数据
        return normalizeCartItems(updated)
      }
    })
  }

  // 从购物车删除商品
  const removeFromCart = (id: string | number) => {
    setItems((prevItems) => {
      // 规范化后删除，使用字符串比较
      const normalized = normalizeCartItems(prevItems)
      return normalized.filter((item) => String(item.id) !== String(id))
    })
  }

  // 更新商品数量
  const updateQuantity = (id: string | number, quantity: number) => {
    if (quantity <= 0) {
      // 如果数量 <= 0，删除该商品
      removeFromCart(id)
      return
    }

    setItems((prevItems) => {
      // 规范化后更新，使用字符串比较
      const normalized = normalizeCartItems(prevItems)
      const updated = normalized.map((item) =>
        String(item.id) === String(id) ? { ...item, quantity } : item
      )
      // 再次规范化确保一致性
      return normalizeCartItems(updated)
    })
  }

  // 清空购物车
  const clearCart = () => {
    setItems([])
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

  const value: CartState = {
    items,
    isHydrated,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getTotal,
    getItemCount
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

