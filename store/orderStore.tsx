'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

// 订单项数据结构
export interface OrderItem {
  id: string
  productId: number
  quantity: number
  price: number
}

// 订单状态类型（小写）
export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled'

// 时间线记录
export interface TimelineEntry {
  status: OrderStatus
  time: string
}

// 收货信息
export interface ShippingInfo {
  name: string
  phone: string
  address: string
  note?: string
}

// 订单金额明细
export interface OrderAmounts {
  itemsTotal: number    // 商品总价
  taxAmount: number      // 销售税
  shippingFee: number    // 运费
  grandTotal: number     // 应付总额
}

// 订单数据结构
export interface Order {
  id: string
  userId: string | null  // 关联用户ID（Supabase UUID，如果已登录）
  items: OrderItem[]
  total: number          // 保留向后兼容，等于 grandTotal
  createdAt: string
  status: OrderStatus
  shippingInfo: ShippingInfo
  timeline: TimelineEntry[]  // 订单状态时间线
  amounts?: OrderAmounts     // 金额明细（新增字段）
  paidAt?: string            // 支付时间（新增字段）
}

// 订单状态接口
interface OrderState {
  orders: Order[]
  isHydrated: boolean
  createOrder: (userId: string | null, cartItems: { id: number; quantity: number; price?: number }[], total: number, shippingInfo: ShippingInfo, amounts?: OrderAmounts) => string
  getOrder: (orderId: string) => Order | undefined
  getOrders: (userId?: string | null) => Order[]
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  mockPay: (orderId: string) => Promise<boolean>  // 模拟支付
  clearOrders: () => void
}

// localStorage 键名
const ORDERS_STORAGE_KEY = 'diy_orders'

// 创建 Context
const OrderContext = createContext<OrderState | undefined>(undefined)

// OrderProvider 组件
export function OrderProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([])
  const [isHydrated, setIsHydrated] = useState(false)

  // 从 localStorage 读取所有订单
  const loadOrdersFromStorage = (): Order[] => {
    try {
      const stored = localStorage.getItem(ORDERS_STORAGE_KEY)
      if (stored) {
        const parsedOrders = JSON.parse(stored) as Order[]
        if (Array.isArray(parsedOrders)) {
          // 兼容旧订单：如果没有 timeline，创建默认 timeline
          const normalizedOrders = parsedOrders.map((order) => {
            if (!order.timeline || order.timeline.length === 0) {
              return {
                ...order,
                timeline: [
                  {
                    status: (order.status || 'pending') as OrderStatus,
                    time: order.createdAt
                  }
                ]
              }
            }
            return order
          })
          return normalizedOrders
        }
      }
    } catch (error) {
      console.error('Failed to load orders from localStorage:', error)
    }
    return []
  }

  // 保存所有订单到 localStorage
  const saveOrdersToStorage = (ordersToSave: Order[]) => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(ordersToSave))
    } catch (error) {
      console.error('Failed to save orders to localStorage:', error)
    }
  }

  // 初始化：从 localStorage 读取订单（仅在客户端）
  useEffect(() => {
    const loadedOrders = loadOrdersFromStorage()
    setOrders(loadedOrders)
    setIsHydrated(true)
  }, [])

  // 同步订单到 localStorage（仅在状态变化时，不包括初始化）
  useEffect(() => {
    if (isHydrated) {
      saveOrdersToStorage(orders)
    }
  }, [orders, isHydrated])

  // 创建订单
  const createOrder = (
    userId: string | null,
    cartItems: { id: number; quantity: number; price?: number }[],
    total: number,
    shippingInfo: ShippingInfo,
    amounts?: OrderAmounts
  ): string => {
    const orderId = `ORD${Date.now()}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`
    const createdAt = new Date().toISOString()

    // 从购物车项创建订单项
    const orderItems: OrderItem[] = cartItems.map((item, index) => {
      const itemPrice = item.price || 0
      return {
        id: `${orderId}-${index}`,
        productId: item.id,
        quantity: item.quantity,
        price: itemPrice
      }
    })

    // 使用传入的金额明细，如果没有则使用 total 作为 grandTotal
    const orderAmounts: OrderAmounts = amounts || {
      itemsTotal: total,
      taxAmount: 0,
      shippingFee: 0,
      grandTotal: total
    }

    const newOrder: Order = {
      id: orderId,
      userId,
      items: orderItems,
      total: orderAmounts.grandTotal, // 保持向后兼容
      createdAt,
      status: 'pending',
      shippingInfo,
      timeline: [
        {
          status: 'pending',
          time: createdAt
        }
      ],
      amounts: orderAmounts
    }

    // 更新状态
    setOrders((prev) => {
      const updatedOrders = [...prev, newOrder]
      // 立即保存到 localStorage（不等待 useEffect）
      saveOrdersToStorage(updatedOrders)
      return updatedOrders
    })
    
    return orderId
  }

  // 获取单个订单
  const getOrder = (orderId: string): Order | undefined => {
    return orders.find((order) => order.id === orderId)
  }

  // 更新订单状态（同时更新时间线）
  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) => {
      const updatedOrders = prev.map((order) => {
        if (order.id === orderId) {
          const newTimelineEntry: TimelineEntry = {
            status,
            time: new Date().toISOString()
          }
          return {
            ...order,
            status,
            timeline: [...(order.timeline || []), newTimelineEntry]
          }
        }
        return order
      })
      // 立即保存到 localStorage
      saveOrdersToStorage(updatedOrders)
      return updatedOrders
    })
  }

  // 模拟支付（标记为 mockPay，未来可替换为真实支付逻辑）
  const mockPay = async (orderId: string): Promise<boolean> => {
    return new Promise((resolve) => {
      // 模拟支付延迟
      setTimeout(() => {
        setOrders((prev) => {
          const paidStatus: OrderStatus = 'paid'
          const updatedOrders = prev.map((order) => {
            if (order.id === orderId) {
              const paidAt = new Date().toISOString()
              const newTimelineEntry: TimelineEntry = {
                status: paidStatus,
                time: paidAt
              }
              return {
                ...order,
                status: paidStatus,
                paidAt,
                timeline: [...(order.timeline || []), newTimelineEntry]
              }
            }
            return order
          })
          // 立即保存到 localStorage
          saveOrdersToStorage(updatedOrders)
          resolve(true)
          return updatedOrders
        })
      }, 1000) // 模拟 1 秒延迟
    })
  }

  // 获取订单（可筛选用户）
  const getOrders = (userId?: string | null): Order[] => {
    if (userId !== undefined && userId !== null) {
      return orders.filter((order) => order.userId === userId).sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
    }
    return orders.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }

  // 清空所有订单
  const clearOrders = () => {
    setOrders([])
  }

  const value: OrderState = {
    orders,
    isHydrated,
    createOrder,
    getOrder,
    getOrders,
    updateOrderStatus,
    mockPay,
    clearOrders
  }

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>
}

// 自定义 Hook：使用订单
export function useOrder() {
  const context = useContext(OrderContext)
  if (context === undefined) {
    throw new Error('useOrder must be used within an OrderProvider')
  }
  return context
}

