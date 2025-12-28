'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/store/authStore'
import { useOrder, type Order, type OrderStatus } from '@/store/orderStore'
import { getProductById } from '@/data/products'
import { formatPriceUSD } from '@/utils/price'

export default function OrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.orderId as string
  const { currentUser, isHydrated: isAuthHydrated } = useAuth()
  const { getOrder, updateOrderStatus } = useOrder()
  const [order, setOrder] = useState<Order | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0) // 用于强制刷新

  useEffect(() => {
    if (!isAuthHydrated) return

    // 如果未登录，跳转到登录页面
    if (!currentUser) {
      router.push('/login')
      return
    }

    // 查找订单
    const foundOrder = getOrder(orderId)

    // 如果找不到订单或订单不属于当前用户，显示404
    if (!foundOrder || foundOrder.userId !== currentUser.id) {
      setIsLoading(false)
      return
    }

    setOrder(foundOrder)
    setIsLoading(false)
  }, [orderId, currentUser, isAuthHydrated, getOrder, router, refreshKey])

  // 处理取消订单
  const handleCancelOrder = () => {
    if (!order || order.status !== 'pending') return

    if (confirm('确定要取消这个订单吗？')) {
      updateOrderStatus(orderId, 'cancelled')
      // 刷新订单数据
      setTimeout(() => {
        const updatedOrder = getOrder(orderId)
        if (updatedOrder) {
          setOrder(updatedOrder)
          setRefreshKey((prev) => prev + 1)
        }
      }, 100)
    }
  }

  // 处理确认收货
  const handleConfirmReceipt = () => {
    if (!order || order.status !== 'processing') return

    if (confirm('确认已收到商品吗？')) {
      updateOrderStatus(orderId, 'completed')
      // 刷新订单数据
      setTimeout(() => {
        const updatedOrder = getOrder(orderId)
        if (updatedOrder) {
          setOrder(updatedOrder)
          setRefreshKey((prev) => prev + 1)
        }
      }, 100)
    }
  }

  // 模拟后台操作（开发模式）
  const handleAdminStatusChange = (newStatus: OrderStatus) => {
    if (!order) return
    updateOrderStatus(orderId, newStatus)
    // 刷新订单数据
    setTimeout(() => {
      const updatedOrder = getOrder(orderId)
      if (updatedOrder) {
        setOrder(updatedOrder)
        setRefreshKey((prev) => prev + 1)
      }
    }, 100)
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

  // 获取状态显示文本和颜色
  const getStatusInfo = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
        return { text: '待支付', color: 'text-yellow-600 bg-yellow-50' }
      case 'paid':
        return { text: '已支付', color: 'text-blue-600 bg-blue-50' }
      case 'processing':
        return { text: '处理中', color: 'text-blue-600 bg-blue-50' }
      case 'shipped':
        return { text: '已发货', color: 'text-purple-600 bg-purple-50' }
      case 'completed':
        return { text: '已完成', color: 'text-green-600 bg-green-50' }
      case 'cancelled':
        return { text: '已取消', color: 'text-gray-600 bg-gray-50' }
      default:
        return { text: '未知', color: 'text-gray-600 bg-gray-50' }
    }
  }

  // 获取状态中文名称
  const getStatusText = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
        return '待支付'
      case 'paid':
        return '已支付'
      case 'processing':
        return '处理中'
      case 'shipped':
        return '已发货'
      case 'completed':
        return '已完成'
      case 'cancelled':
        return '已取消'
      default:
        return '未知'
    }
  }

  // 格式化时间线时间
  const formatTimelineTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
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

  // 订单不存在或不属于当前用户
  if (!order) {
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
              <p className="text-gray-600 mb-6">抱歉，找不到该订单信息</p>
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

  // 使用订单中保存的金额明细（如果有），否则计算
  const itemsTotal = order.amounts?.itemsTotal ?? order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )
  const taxAmount = order.amounts?.taxAmount ?? 0
  const shippingFee = order.amounts?.shippingFee ?? 0
  const grandTotal = order.amounts?.grandTotal ?? order.total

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

          {/* 3️⃣ 订单进度（时间线） */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">订单进度</h2>
            <div className="space-y-4">
              {order.timeline && order.timeline.length > 0 ? (
                // 按时间排序（从早到晚）
                [...order.timeline]
                  .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime())
                  .map((entry, index) => {
                    const isCurrent = entry.status === order.status
                    const statusInfo = getStatusInfo(entry.status)
                    return (
                      <div key={index} className="relative">
                        {/* 时间线节点 */}
                        <div
                          className={`flex items-start gap-4 p-4 rounded-lg border-2 ${
                            isCurrent
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 bg-gray-50'
                          }`}
                        >
                          {/* 状态点 */}
                          <div
                            className={`w-3 h-3 rounded-full mt-2 flex-shrink-0 ${
                              isCurrent ? 'bg-blue-500' : 'bg-gray-400'
                            }`}
                          />
                          {/* 内容 */}
                          <div className="flex-1">
                            <h3
                              className={`font-semibold mb-1 ${
                                isCurrent ? 'text-blue-600' : 'text-gray-700'
                              }`}
                            >
                              {getStatusText(entry.status)}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {formatTimelineTime(entry.time)}
                            </p>
                          </div>
                          {/* 当前状态标签 */}
                          {isCurrent && (
                            <span className={`px-2 py-1 rounded text-xs font-semibold ${statusInfo.color}`}>
                              当前状态
                            </span>
                          )}
                        </div>
                        {/* 连接线（最后一个不显示） */}
                        {index < order.timeline.length - 1 && (
                          <div className="absolute left-6 top-12 w-0.5 h-4 bg-gray-300" />
                        )}
                      </div>
                    )
                  })
              ) : (
                <p className="text-gray-500 text-center py-4">暂无进度信息</p>
              )}
            </div>
          </div>

          {/* 2️⃣ 收货信息 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">收货信息</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">收货人姓名</p>
                <p className="text-base font-medium text-gray-900">{order.shippingInfo.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">联系电话</p>
                <p className="text-base font-medium text-gray-900">{order.shippingInfo.phone}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm text-gray-600 mb-1">收货地址</p>
                <p className="text-base font-medium text-gray-900">{order.shippingInfo.address}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm text-gray-600 mb-1">备注</p>
                <p className="text-base text-gray-900">
                  {order.shippingInfo.note || '无'}
                </p>
              </div>
            </div>
          </div>

          {/* 3️⃣ 商品列表 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">商品列表</h2>
            <div className="space-y-4">
              {order.items.map((item) => {
                const product = getProductById(item.productId)
                if (!product) return null

                const itemSubtotal = item.price * item.quantity

                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                  >
                    {/* 商品图片 */}
                    <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      <div
                        className="w-full h-full bg-cover bg-center"
                        style={{ backgroundImage: `url(${product.image})` }}
                      />
                    </div>

                    {/* 商品信息 */}
                    <div className="flex-1 min-w-0">
                      <Link href={`/products/${product.id}`}>
                        <h3 className="text-base font-semibold text-gray-900 hover:text-blue-600 transition-colors mb-1">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="text-sm text-gray-600">
                        {product.brand} / {product.category}
                      </p>
                    </div>

                    {/* 单价 */}
                    <div className="text-right min-w-[100px]">
                      <p className="text-sm text-gray-600 mb-1">单价</p>
                      <p className="text-base font-semibold text-gray-900">
                        {formatPriceUSD(item.price)}
                      </p>
                    </div>

                    {/* 数量 */}
                    <div className="text-center min-w-[80px]">
                      <p className="text-sm text-gray-600 mb-1">数量</p>
                      <p className="text-base font-semibold text-gray-900">
                        x{item.quantity}
                      </p>
                    </div>

                    {/* 小计 */}
                    <div className="text-right min-w-[120px]">
                      <p className="text-sm text-gray-600 mb-1">小计</p>
                      <p className="text-lg font-bold text-red-600">
                        {formatPriceUSD(itemSubtotal)}
                      </p>
                    </div>
                  </div>
                )
              })}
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

          {/* 5️⃣ 操作按钮 */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <Link
              href="/orders"
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center"
            >
              返回订单列表
            </Link>
            {order.status === 'pending' && (
              <>
                <Link
                  href={`/checkout/pay?orderId=${order.id}`}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center"
                >
                  去支付
                </Link>
                <button
                  onClick={handleCancelOrder}
                  className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
                >
                  取消订单
                </button>
              </>
            )}
            {order.status === 'processing' && (
              <button
                onClick={handleConfirmReceipt}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                确认收货
              </button>
            )}
          </div>

          {/* 6️⃣ 模拟后台面板（仅开发模式） */}
          {process.env.NODE_ENV === 'development' && (
            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <span>🔧</span>
                <span>模拟后台（仅测试）</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  onClick={() => handleAdminStatusChange('processing')}
                  disabled={order.status === 'processing' || order.status === 'cancelled' || order.status === 'completed'}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  订单改为 processing
                </button>
                <button
                  onClick={() => handleAdminStatusChange('shipped')}
                  disabled={order.status === 'shipped' || order.status === 'cancelled' || order.status === 'completed' || order.status === 'pending'}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  订单改为 shipped
                </button>
                <button
                  onClick={() => handleAdminStatusChange('completed')}
                  disabled={order.status === 'completed' || order.status === 'cancelled' || order.status === 'pending'}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  订单改为 completed
                </button>
              </div>
              <p className="text-sm text-gray-600 mt-3">
                提示：此面板仅在开发模式下显示，用于测试订单状态流转
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

