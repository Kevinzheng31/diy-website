'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import { getStatusText, getStatusColor, type OrderStatus } from '@/utils/orderStatus'

// 统一SKU抽象：使用display_snapshot（不再使用product字段）
interface DisplaySnapshot {
  name: string
  image_url?: string | null
  specs?: Record<string, any> | null
  source_label?: string | null
}

interface OrderItem {
  id: string
  product_id: string
  quantity: number
  price_each: number
  subtotal: number
  display_snapshot: DisplaySnapshot | null  // 展示快照（优先使用）
  product: null  // 不再使用，设为null（向后兼容）
}

interface Order {
  id: string
  user_id: string
  status: string
  total_amount: number
  created_at: string
  shipping_name: string
  shipping_phone: string
  shipping_address: string
  items: OrderItem[]
}

export default function AdminOrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.id as string

  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // 加载订单详情
  useEffect(() => {
    async function loadOrderDetail() {
      if (!orderId) {
        setError('订单ID无效')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError || !session?.access_token) {
          console.error('[Admin Order Detail] 获取 session 失败:', sessionError)
          setError('请重新登录')
          setLoading(false)
          return
        }

        // 调用 admin 专用的订单详情 API
        const response = await fetch(`/api/admin/orders/${orderId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${session.access_token}`
          }
        })

        const result = await response.json()

        if (!response.ok || !result.success) {
          console.error('[Admin Order Detail] 获取订单详情失败:', result)
          setError(result.message || '获取订单详情失败')
          setLoading(false)
          return
        }

        // 转换数据格式（统一SKU抽象，优先使用display_snapshot）
        const orderData = result.order
        setOrder({
          id: orderData.id,
          user_id: orderData.user_id,
          status: orderData.status,
          total_amount: orderData.total_amount,
          created_at: orderData.created_at,
          shipping_name: orderData.shipping_name,
          shipping_phone: orderData.shipping_phone,
          shipping_address: orderData.shipping_address,
          items: (orderData.items || []).map((item: any) => ({
            id: item.id,
            product_id: item.product_id,
            quantity: item.quantity,
            price_each: item.price_each,
            subtotal: item.subtotal,
            display_snapshot: item.display_snapshot || null,  // 优先使用display_snapshot
            product: null  // 不再使用
          }))
        })
      } catch (err: any) {
        console.error('[Admin Order Detail] 加载订单详情失败:', err)
        setError(err.message || '加载订单详情失败')
      } finally {
        setLoading(false)
      }
    }

    loadOrderDetail()
  }, [orderId])

  // 更新订单状态
  const handleStatusUpdate = async (nextStatus: OrderStatus) => {
    if (!order || isUpdatingStatus) return

    const confirmed = window.confirm(
      nextStatus === 'paid'
        ? '确认将此订单标记为已支付吗？'
        : nextStatus === 'cancelled'
        ? '确认取消此订单吗？取消后库存将自动回滚。'
        : '确认更新订单状态吗？'
    )

    if (!confirmed) return

    try {
      setIsUpdatingStatus(true)
      setStatusMessage(null)

      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        setStatusMessage({
          type: 'error',
          text: '请重新登录'
        })
        setIsUpdatingStatus(false)
        return
      }

      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nextStatus
        })
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        setStatusMessage({
          type: 'error',
          text: result.message || '更新订单状态失败'
        })
        setIsUpdatingStatus(false)
        return
      }

      setStatusMessage({
        type: 'success',
        text: '订单状态更新成功'
      })

      // 刷新订单详情
      const refreshResponse = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })

      const refreshResult = await refreshResponse.json()

      if (refreshResponse.ok && refreshResult.success) {
        const orderData = refreshResult.order
        setOrder({
          id: orderData.id,
          user_id: orderData.user_id,
          status: orderData.status,
          total_amount: orderData.total_amount,
          created_at: orderData.created_at,
          shipping_name: orderData.shipping_name,
          shipping_phone: orderData.shipping_phone,
          shipping_address: orderData.shipping_address,
          items: (orderData.items || []).map((item: any) => ({
            id: item.id,
            product_id: item.product_id,
            quantity: item.quantity,
            price_each: item.price_each,
            subtotal: item.subtotal,
            display_snapshot: item.display_snapshot || null,  // 优先使用display_snapshot
            product: null  // 不再使用
          }))
        })
      }
    } catch (err: any) {
      console.error('[Admin Order Detail] 更新订单状态失败:', err)
      setStatusMessage({
        type: 'error',
        text: err.message || '更新订单状态失败'
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  // 格式化金额
  const formatAmount = (amount: number) => {
    return `$${amount?.toFixed(2) || '0.00'}`
  }

  // 格式化时间
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  // 加载状态
  if (loading) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-secondary">加载中...</p>
          </div>
        </div>
      </div>
    )
  }

  // 错误状态
  if (error || !order) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600">加载失败: {error || '订单不存在'}</p>
            <button
              onClick={() => router.push('/admin/orders')}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              返回订单列表
            </button>
          </div>
        </div>
      </div>
    )
  }

  const isPending = order.status === 'pending'

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题和返回按钮 */}
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => router.push('/admin/orders')}
              className="text-secondary hover:text-primary font-medium inline-flex items-center gap-1 transition-colors"
            >
              <span>⬅</span>
              <span>返回</span>
            </button>
            <h1 className="section-title text-3xl font-bold">订单详情</h1>
          </div>
        </div>

        {/* 状态消息 */}
        {statusMessage && (
          <div className={`mb-4 p-4 rounded-lg ${
            statusMessage.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-600'
              : 'bg-red-50 border border-red-200 text-red-600'
          }`}>
            {statusMessage.text}
          </div>
        )}

        {/* 订单基础信息 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-bold text-primary mb-4">订单信息</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted mb-1">订单 ID</div>
              <div className="text-sm font-medium text-primary">{order.id}</div>
            </div>
            <div>
              <div className="text-sm text-muted mb-1">用户 ID</div>
              <div className="text-sm font-medium text-primary">{order.user_id}</div>
            </div>
            <div>
              <div className="text-sm text-muted mb-1">订单状态</div>
              <div>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status as any)}`}>
                  {getStatusText(order.status as any)}
                </span>
              </div>
            </div>
            <div>
              <div className="text-sm text-muted mb-1">总金额</div>
              <div className="text-sm font-medium text-primary">{formatAmount(order.total_amount)}</div>
            </div>
            <div>
              <div className="text-sm text-muted mb-1">创建时间</div>
              <div className="text-sm text-primary">{formatDate(order.created_at)}</div>
            </div>
          </div>
        </div>

        {/* 收货信息 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-bold text-primary mb-4">收货信息</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted mb-1">收货人</div>
              <div className="text-sm text-primary">{order.shipping_name}</div>
            </div>
            <div>
              <div className="text-sm text-muted mb-1">联系电话</div>
              <div className="text-sm text-primary">{order.shipping_phone}</div>
            </div>
            <div className="md:col-span-2">
              <div className="text-sm text-muted mb-1">收货地址</div>
              <div className="text-sm text-primary">{order.shipping_address}</div>
            </div>
          </div>
        </div>

        {/* 商品列表 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-bold text-primary mb-4">商品列表</h2>
          {order.items.length === 0 ? (
            <div className="text-center text-secondary py-4">
              <p>暂无商品</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="surface-variant border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      商品信息
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-muted uppercase tracking-wider">
                      单价
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-muted uppercase tracking-wider">
                      数量
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-muted uppercase tracking-wider">
                      小计
                    </th>
                  </tr>
                </thead>
                <tbody className="surface-elevated divide-y divide-gray-200">
                  {order.items.map((item) => {
                    // 完全使用display_snapshot展示商品信息（统一SKU抽象）
                    const display = item.display_snapshot

                    // 从 specs JSONB 中提取规格信息（model/spec/title）
                    const getSpecText = (specs: Record<string, any> | null | undefined): string | null => {
                      if (!specs || typeof specs !== 'object') return null
                      
                      const specFields = ['model', 'spec', 'title', '型号', '规格', '核心数', '容量', '频率', 'parts']
                      for (const field of specFields) {
                        if (specs[field]) {
                          return typeof specs[field] === 'string' ? specs[field] : String(specs[field])
                        }
                      }
                      
                      const firstSpec = Object.entries(specs).find(([_, value]) => value != null)
                      return firstSpec ? `${firstSpec[0]}: ${firstSpec[1]}` : null
                    }

                    const specText = display?.specs ? getSpecText(display.specs) : null

                    return (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            {display?.image_url && (
                              <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                <img
                                  src={display.image_url}
                                  alt={display.name || '商品图片'}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement
                                    target.style.display = 'none'
                                  }}
                                />
                              </div>
                            )}
                            {!display?.image_url && (
                              <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center">
                                <span className="text-xs text-gray-400">无图</span>
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              {display?.name ? (
                                <>
                                  {display.source_label && (
                                    <div className="text-xs text-orange-600 mb-0.5 font-semibold">
                                      {display.source_label}
                                    </div>
                                  )}
                                  <div className="text-sm font-semibold text-primary mb-1">
                                    {display.name}
                                  </div>
                                  {specText && (
                                    <div className="text-xs text-secondary mb-1">
                                      {specText}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="text-sm text-secondary italic">
                                  商品信息不可用（历史快照缺失）
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm text-primary">{formatAmount(item.price_each)}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="text-sm text-primary">{item.quantity}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm font-medium text-primary">{formatAmount(item.subtotal)}</div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot className="surface-variant border-t border-gray-200">
                  <tr>
                    <td colSpan={3} className="px-6 py-4 text-right text-sm font-medium text-primary">
                      总计：
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-primary">
                      {formatAmount(order.total_amount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* 状态操作按钮（仅 pending 状态显示） */}
        {isPending && (
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-primary mb-4">订单操作</h2>
            <div className="flex gap-4">
              <button
                onClick={() => handleStatusUpdate('paid')}
                disabled={isUpdatingStatus}
                className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                  isUpdatingStatus
                    ? 'bg-gray-200 text-muted cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isUpdatingStatus ? '处理中...' : '标记为已支付'}
              </button>
              <button
                onClick={() => handleStatusUpdate('cancelled')}
                disabled={isUpdatingStatus}
                className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                  isUpdatingStatus
                    ? 'bg-gray-200 text-muted cursor-not-allowed'
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {isUpdatingStatus ? '处理中...' : '取消订单'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

