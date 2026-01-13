'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { getStatusText, getStatusColor } from '@/utils/orderStatus'

interface Order {
  id: string
  user_id: string
  user_email: string | null
  status: string
  total_amount: number
  created_at: string
  shipping_name: string
  shipping_phone: string
  shipping_address: string
}

export default function AdminOrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 加载订单列表
  useEffect(() => {
    async function loadOrders() {
      try {
        setLoading(true)
        setError(null)

        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError || !session?.access_token) {
          console.error('[Admin Orders] 获取 session 失败:', sessionError)
          setError('请重新登录')
          setLoading(false)
          return
        }

        const response = await fetch('/api/admin/orders', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${session.access_token}`
          }
        })

        const result = await response.json()

        if (!response.ok || !result.success) {
          console.error('[Admin Orders] 获取订单列表失败:', result)
          setError(result.message || '获取订单列表失败')
          setLoading(false)
          return
        }

        setOrders(result.data?.orders || [])
      } catch (err: any) {
        console.error('[Admin Orders] 加载订单列表失败:', err)
        setError(err.message || '加载订单列表失败')
      } finally {
        setLoading(false)
      }
    }

    loadOrders()
  }, [])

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
      minute: '2-digit'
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
  if (error) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600">加载失败: {error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              重试
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题和返回按钮 */}
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => router.push('/admin')}
              className="text-secondary hover:text-primary font-medium inline-flex items-center gap-1 transition-colors"
            >
              <span>⬅</span>
              <span>返回</span>
            </button>
            <h1 className="section-title text-3xl font-bold">订单管理</h1>
          </div>
        </div>

        {/* 订单表格 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 overflow-hidden">
          {orders.length === 0 ? (
            <div className="p-8 text-center text-secondary">
              <p>暂无订单数据</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="surface-variant border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      订单 ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      用户邮箱
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      总金额
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      状态
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      创建时间
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="surface-elevated divide-y divide-gray-200">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-primary">{order.id}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-secondary">
                          {order.user_email || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-primary">
                          {formatAmount(order.total_amount)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status as any)}`}>
                          {getStatusText(order.status as any)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-secondary">
                          {formatDate(order.created_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-blue-600 hover:text-blue-700 font-semibold text-sm"
                        >
                          查看详情
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 统计信息 */}
        {orders.length > 0 && (
          <div className="mt-4 text-sm text-secondary">
            共 {orders.length} 个订单
          </div>
        )}
      </div>
    </div>
  )
}

