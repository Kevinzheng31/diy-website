'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/store/authStore'
import { formatPriceUSD } from '@/utils/price'
import { supabase } from '@/lib/supabaseClient'
import { getStatusText, getStatusColor, type OrderStatus } from '@/utils/orderStatus'

// API 返回的订单数据类型（数据库字段，snake_case，统一SKU抽象）
interface DisplaySnapshotFromAPI {
  name: string
  image_url?: string | null
  specs?: Record<string, any> | null
  source_label?: string | null
}

interface OrderItemFromAPI {
  id: string
  product_id: string
  quantity: number
  price_each: number
  subtotal: number
  display_snapshot: DisplaySnapshotFromAPI | null  // 展示快照（优先使用）
  product: null  // 不再使用，设为null
}

interface OrderFromAPI {
  id: string
  user_id: string
  status: string
  total_amount: number
  created_at: string
  shipping_name: string
  shipping_phone: string
  shipping_address: string
  items: OrderItemFromAPI[]
}

// 前端 UI 使用的订单数据类型（camelCase，统一SKU抽象）
interface UIDisplaySnapshot {
  name: string
  imageUrl?: string | null
  specs?: Record<string, any> | null
  sourceLabel?: string | null
}

interface UIOrderItem {
  id: string
  productId: string  // 保持为 string (UUID)
  quantity: number
  price: number
  subtotal: number
  display: UIDisplaySnapshot | null  // 展示快照（必须使用）
  product: null  // 不再使用，设为null
}

interface UIOrder {
  id: string
  userId: string
  status: string
  total: number
  createdAt: string
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  items: UIOrderItem[]
}

export default function OrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.orderId as string
  const { currentUser, isHydrated: isAuthHydrated } = useAuth()
  
  const [order, setOrder] = useState<UIOrder | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // 字段转换函数：将 API 返回的数据转换为前端 UI 使用的格式（统一SKU抽象）
  const transformOrderData = (apiOrder: OrderFromAPI): UIOrder => {
    return {
      id: apiOrder.id,
      userId: apiOrder.user_id,
      status: apiOrder.status,
      total: apiOrder.total_amount,  // total_amount → total
      createdAt: apiOrder.created_at,  // created_at → createdAt
      shippingName: apiOrder.shipping_name,
      shippingPhone: apiOrder.shipping_phone,
      shippingAddress: apiOrder.shipping_address,
      items: apiOrder.items.map(item => ({
        id: item.id,
        productId: item.product_id,  // 保持为 string (UUID)
        quantity: item.quantity,
        price: item.price_each,
        subtotal: item.subtotal,
        display: item.display_snapshot ? {
          name: item.display_snapshot.name,
          imageUrl: item.display_snapshot.image_url || null,
          specs: item.display_snapshot.specs || null,
          sourceLabel: item.display_snapshot.source_label || null
        } : {
          name: '商品信息不可用（历史快照缺失）',
          imageUrl: null,
          specs: null,
          sourceLabel: null
        },
        product: null  // 不再使用
      }))
    }
  }

  // 从 API 获取订单详情
  useEffect(() => {
    // 等待认证状态初始化完成
    if (!isAuthHydrated) return

    // 如果未登录，跳转到登录页面
    if (!currentUser) {
      router.push('/login')
      return
    }

    // 如果没有 orderId，不执行请求
    if (!orderId) {
      setIsLoading(false)
      setError('订单ID无效')
      return
    }

    // 获取订单详情
    async function fetchOrderDetail() {
      try {
        setIsLoading(true)
        setError(null)

        // 1. 获取当前 session 的 access_token
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError || !session?.access_token) {
          console.error('[Order Detail] 获取 session 失败:', sessionError)
          setError('请重新登录')
          setIsLoading(false)
          return
        }

        // 2. 调用 API 获取订单详情
        const response = await fetch(`/api/orders/${orderId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${session.access_token}`
          }
        })

        // 3. 处理响应
        const result = await response.json()

        if (!response.ok || !result.success) {
          // 404: 订单不存在或无权限
          if (response.status === 404) {
            setError('订单不存在或无权限访问')
          } else if (response.status === 401) {
            setError('登录已过期，请重新登录')
            router.push('/login')
          } else {
            setError(result.message || '获取订单详情失败')
          }
          setIsLoading(false)
          return
        }

        // 4. 转换数据格式并设置状态
        const transformedOrder = transformOrderData(result.order)
        setOrder(transformedOrder)
        setIsLoading(false)
      } catch (err) {
        console.error('[Order Detail] 获取订单详情失败:', err)
        setError('网络错误，请稍后重试')
        setIsLoading(false)
      }
    }

    fetchOrderDetail()
  }, [orderId, currentUser, isAuthHydrated, router])

  // 刷新订单详情（在状态更新后调用）
  const refreshOrderDetail = async () => {
    if (!orderId || !currentUser) return

    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        console.error('[Order Detail] 刷新订单详情失败: 无法获取 session')
        return
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })

      const result = await response.json()

      if (response.ok && result.success) {
        const transformedOrder = transformOrderData(result.order)
        setOrder(transformedOrder)
      }
    } catch (err) {
      console.error('[Order Detail] 刷新订单详情失败:', err)
    }
  }

  // 更新订单状态
  const handleUpdateStatus = async (newStatus: OrderStatus) => {
    if (!order || isUpdatingStatus) return

    // 根据操作类型显示确认对话框
    let confirmMessage = ''
    if (newStatus === 'cancelled') {
      confirmMessage = '确定要取消这个订单吗？取消后将无法恢复。'
    } else if (newStatus === 'completed') {
      confirmMessage = '确认已收到商品吗？'
    }

    if (confirmMessage && !confirm(confirmMessage)) {
      return
    }

    try {
      setIsUpdatingStatus(true)
      setStatusMessage(null)

      // 1. 获取当前 session 的 access_token
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        setStatusMessage({
          type: 'error',
          text: '请重新登录'
        })
        setIsUpdatingStatus(false)
        return
      }

      // 2. 调用 API 更新订单状态
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          nextStatus: newStatus
        })
      })

      const result = await response.json()

      if (response.ok && result.success) {
        // 3. 成功：显示成功消息并刷新订单详情
        setStatusMessage({
          type: 'success',
          text: result.message || '操作成功'
        })

        // 延迟刷新，让用户看到成功消息
        setTimeout(() => {
          refreshOrderDetail()
          // 3 秒后清除消息
          setTimeout(() => {
            setStatusMessage(null)
          }, 3000)
        }, 500)
      } else {
        // 4. 失败：显示错误消息
        setStatusMessage({
          type: 'error',
          text: result.message || '操作失败，请稍后重试'
        })

        // 5 秒后清除错误消息
        setTimeout(() => {
          setStatusMessage(null)
        }, 5000)
      }
    } catch (err) {
      console.error('[Order Detail] 更新订单状态失败:', err)
      setStatusMessage({
        type: 'error',
        text: '网络错误，请稍后重试'
      })

      setTimeout(() => {
        setStatusMessage(null)
      }, 5000)
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // 获取状态显示信息（使用工具函数）
  const getStatusInfo = (status: string) => {
    return {
      text: getStatusText(status as OrderStatus),
      color: getStatusColor(status as OrderStatus)
    }
  }

  // 加载中状态
  if (!isAuthHydrated || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 未登录状态（会在 useEffect 中跳转）
  if (!currentUser) {
    return null
  }

  // 错误状态或订单不存在
  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <svg
                className="w-24 h-24 mx-auto mb-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">订单不存在</h1>
              <p className="text-gray-600 mb-6">{error || '抱歉，找不到该订单信息'}</p>
              <Link
                href="/orders"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                返回订单列表
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 计算商品总价（从 items 计算，因为数据库可能没有保存明细金额）
  const itemsTotal = order.items.reduce(
    (sum, item) => sum + item.subtotal,
    0
  )

  // 注意：数据库中没有保存税费和运费，这里暂时使用 0
  // 如果未来需要保存这些信息，需要在 orders 表中添加字段
  const taxAmount = 0
  const shippingFee = 0
  const grandTotal = order.total

  const statusInfo = getStatusInfo(order.status)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* 页面标题 */}
          <div className="mb-6">
            <Link
              href="/orders"
              className="text-blue-600 hover:text-blue-700 mb-4 inline-block"
            >
              ← 返回订单列表
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">订单详情</h1>
          </div>

          {/* 1️⃣ 订单头部信息 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">订单编号</p>
                <p className="text-lg font-semibold text-gray-900 font-mono">{order.id}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">下单时间</p>
                <p className="text-lg font-semibold text-gray-900">{formatDate(order.createdAt)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">订单状态</p>
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${statusInfo.color}`}>
                  {statusInfo.text}
                </span>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">订单金额</p>
                <p className="text-2xl font-bold text-red-600">{formatPriceUSD(grandTotal)}</p>
              </div>
            </div>
          </div>

          {/* 2️⃣ 收货信息 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">收货信息</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">收货人姓名</p>
                <p className="text-base font-medium text-gray-900">{order.shippingName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">联系电话</p>
                <p className="text-base font-medium text-gray-900">{order.shippingPhone}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm text-gray-600 mb-1">收货地址</p>
                <p className="text-base font-medium text-gray-900">{order.shippingAddress}</p>
              </div>
            </div>
          </div>

          {/* 3️⃣ 商品列表 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">商品列表</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">商品信息</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">单价</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">数量</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">小计</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => {
                    // 完全使用display快照展示商品信息（统一SKU抽象）
                    const display = item.display

                    // 从 specs JSONB 中提取规格信息（model/spec/title）
                    // 优先查找常见字段：model, spec, title, 核心数, 容量, 规格等
                    const getSpecText = (specs: Record<string, any> | null | undefined): string | null => {
                      if (!specs || typeof specs !== 'object') return null
                      
                      // 按优先级查找规格字段
                      const specFields = ['model', 'spec', 'title', '型号', '规格', '核心数', '容量', '频率', 'parts']
                      for (const field of specFields) {
                        if (specs[field]) {
                          return typeof specs[field] === 'string' ? specs[field] : String(specs[field])
                        }
                      }
                      
                      // 如果没有找到，返回第一个非空字段值
                      const firstSpec = Object.entries(specs).find(([_, value]) => value != null)
                      return firstSpec ? `${firstSpec[0]}: ${firstSpec[1]}` : null
                    }

                    const specText = display?.specs ? getSpecText(display.specs) : null

                    return (
                      <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-4">
                            {/* 商品图片（使用display.imageUrl） */}
                            {display?.imageUrl && (
                              <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                <img
                                  src={display.imageUrl}
                                  alt={display.name || '商品图片'}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    // 图片加载失败时隐藏图片
                                    const target = e.target as HTMLImageElement
                                    target.style.display = 'none'
                                  }}
                                />
                              </div>
                            )}
                            {!display?.imageUrl && (
                              <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center">
                                <span className="text-xs text-gray-400">无图</span>
                              </div>
                            )}

                            {/* 商品信息（完全使用display快照） */}
                            <div className="flex-1 min-w-0">
                              {display?.name && (
                                <>
                                  {display.sourceLabel && (
                                    <p className="text-xs text-orange-600 mb-0.5 font-semibold">{display.sourceLabel}</p>
                                  )}
                                  <h3 className="text-base font-semibold text-gray-900 mb-1">
                                    {display.name}
                                  </h3>
                                  {specText && (
                                    <p className="text-sm text-gray-600 mb-1">
                                      {specText}
                                    </p>
                                  )}
                                </>
                              )}
                              {!display?.name && (
                                <>
                                  <h3 className="text-base font-semibold text-gray-900 mb-1">
                                    商品 ID: {item.productId}
                                  </h3>
                                  <p className="text-sm text-gray-600">商品信息不可用（历史快照缺失）</p>
                                </>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 单价 */}
                        <td className="py-4 px-4 text-right">
                          <p className="text-base font-semibold text-gray-900">
                            {formatPriceUSD(item.price)}
                          </p>
                        </td>

                        {/* 数量 */}
                        <td className="py-4 px-4 text-center">
                          <p className="text-base font-semibold text-gray-900">
                            {item.quantity}
                          </p>
                        </td>

                        {/* 小计 */}
                        <td className="py-4 px-4 text-right">
                          <p className="text-lg font-bold text-red-600">
                            {formatPriceUSD(item.subtotal)}
                          </p>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4️⃣ 订单合计区域 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">订单合计</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-gray-600">
                <span>商品总价</span>
                <span className="font-medium">{formatPriceUSD(itemsTotal)}</span>
              </div>
              {taxAmount > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>销售税</span>
                  <span className="font-medium">{formatPriceUSD(taxAmount)}</span>
                </div>
              )}
              {shippingFee > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>运费</span>
                  <span className="font-medium">{formatPriceUSD(shippingFee)}</span>
                </div>
              )}
              <div className="border-t border-gray-200 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-gray-900">应付总额</span>
                  <span className="text-2xl font-bold text-red-600">
                    {formatPriceUSD(grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 状态更新提示消息 */}
          {statusMessage && (
            <div
              className={`mb-6 p-4 rounded-lg ${
                statusMessage.type === 'success'
                  ? 'bg-green-50 text-green-800 border border-green-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {statusMessage.type === 'success' ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
                <p className="font-medium">{statusMessage.text}</p>
              </div>
            </div>
          )}

          {/* 5️⃣ 操作按钮 */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <Link
              href="/orders"
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center"
            >
              返回订单列表
            </Link>

            {/* 未支付状态：显示支付和取消按钮 */}
            {order.status === 'pending' && (
              <>
                <Link
                  href={`/checkout/pay?orderId=${order.id}`}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center"
                >
                  去支付
                </Link>
                <button
                  onClick={() => handleUpdateStatus('cancelled')}
                  disabled={isUpdatingStatus}
                  className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {isUpdatingStatus ? '处理中...' : '取消订单'}
                </button>
              </>
            )}

            {/* 已发货状态：显示确认收货按钮 */}
            {order.status === 'shipped' && (
              <button
                onClick={() => handleUpdateStatus('completed')}
                disabled={isUpdatingStatus}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {isUpdatingStatus ? '处理中...' : '确认收货'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
