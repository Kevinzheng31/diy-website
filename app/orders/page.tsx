'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/store/authStore'
import { useOrder } from '@/store/orderStore'
import { formatPriceUSD } from '@/utils/price'

export default function OrdersPage() {
  const router = useRouter()
  const { currentUser, isHydrated: isAuthHydrated } = useAuth()
  const { getOrders, isHydrated: isOrderHydrated } = useOrder()

  // 如果未登录，跳转到登录页面（必须在所有条件返回之前调用）
  useEffect(() => {
    if (isAuthHydrated && !currentUser) {
      router.push('/login')
    }
  }, [isAuthHydrated, currentUser, router])

  // 如果还未加载完成，显示加载状态
  if (!isAuthHydrated || !isOrderHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 如果未登录，不渲染内容
  if (!currentUser) {
    return null
  }

  // 获取当前用户的订单
  const orders = getOrders(currentUser.id)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">我的订单</h1>

        {orders.length === 0 ? (
          // 空状态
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
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <p className="text-gray-600 text-lg mb-4">您还没有订单</p>
            <p className="text-gray-500 mb-6">去逛逛商品吧</p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              去购物
            </Link>
          </div>
        ) : (
          // 订单列表
          <div className="space-y-4">
            {orders.map((order) => {
              const orderDate = new Date(order.createdAt)
              const formattedDate = orderDate.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
              })
              const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0)

              return (
                <div
                  key={order.id}
                  className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    {/* 订单信息 */}
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">订单编号</h3>
                        <span className="text-gray-600 font-mono">{order.id}</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="text-gray-500">下单时间：</span>
                          <span className="font-medium">{formattedDate}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">商品数量：</span>
                          <span className="font-medium">{totalItems} 件</span>
                        </div>
                        <div>
                          <span className="text-gray-500">商品种类：</span>
                          <span className="font-medium">{order.items.length} 种</span>
                        </div>
                      </div>
                    </div>

                    {/* 订单金额和操作 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm text-gray-600 mb-1">订单金额</p>
                        <p className="text-2xl font-bold text-red-600">
                          {formatPriceUSD(order.total)}
                        </p>
                      </div>
                      <Link
                        href={`/orders/${order.id}`}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold text-center"
                      >
                        查看详情
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

