'use client'

// 强制动态渲染，避免构建时预渲染导致 useSearchParams() 报错
export const dynamic = 'force-dynamic'

import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState, Suspense } from 'react'
import { useAuth } from '@/store/authStore'
import { useOrder } from '@/store/orderStore'
import { formatPriceUSD } from '@/utils/price'
import { markOrderDraftAsPaid, getOrderDraft } from '@/utils/orderDraftStorage'
import { clearBuildDraft } from '@/utils/buildDraftStorage'

// 提取使用 useSearchParams 的子组件
function PaySuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { currentUser, isHydrated: isAuthHydrated } = useAuth()
  const { getOrder, isHydrated: isOrderHydrated } = useOrder()
  const [orderId, setOrderId] = useState<string | null>(null)
  const [order, setOrder] = useState<ReturnType<typeof getOrder>>(undefined)

  useEffect(() => {
    if (!isAuthHydrated || !isOrderHydrated) return

    const id = searchParams.get('orderId')
    
    if (!id) {
      router.push('/orders')
      return
    }

    setOrderId(id)

    // 如果未登录，跳转到登录页
    if (!currentUser) {
      router.push(`/login?redirect=${encodeURIComponent(`/checkout/pay-success?orderId=${id}`)}`)
      return
    }

    // 查找订单
    const foundOrder = getOrder(id)

    // 如果找不到订单或订单不属于当前用户，跳转到订单列表
    if (!foundOrder || foundOrder.userId !== currentUser.id) {
      router.push('/orders')
      return
    }

    setOrder(foundOrder)

    // 如果是来自装机中心的订单，标记 orderDraft 为已支付
    const orderDraft = getOrderDraft()
    if (orderDraft && !orderDraft.paid) {
      markOrderDraftAsPaid()
      
      // 询问是否保留 buildDraft
      setTimeout(() => {
        const shouldKeep = confirm('支付成功！是否保留您的装机配置以便下次继续编辑？\n\n点击"确定"保留配置，点击"取消"清除配置。')
        if (!shouldKeep) {
          clearBuildDraft()
        }
      }, 500)
    }
  }, [searchParams, currentUser, isAuthHydrated, isOrderHydrated, getOrder, router])

  if (!isAuthHydrated || !isOrderHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  if (!orderId || !order) {
    return null
  }

  const grandTotal = order.amounts?.grandTotal ?? order.total

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* 成功提示 */}
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center mb-6">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-12 h-12 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">支付成功 🎉</h1>
            <p className="text-gray-600">您的订单已成功支付，我们将尽快为您处理</p>
          </div>

          {/* 订单信息 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">订单信息</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">订单编号</span>
                <span className="font-semibold text-gray-900 font-mono">{order.id}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">支付金额</span>
                <span className="text-2xl font-bold text-red-600">
                  {formatPriceUSD(grandTotal)}
                </span>
              </div>
              {order.paidAt && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600">支付时间</span>
                  <span className="font-semibold text-gray-900">
                    {new Date(order.paidAt).toLocaleString('zh-CN')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href="/"
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center"
            >
              返回首页
            </Link>
            <Link
              href={`/orders/${order.id}`}
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center"
            >
              查看订单
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

// 主组件，用 Suspense 包裹使用 useSearchParams 的子组件
export default function PaySuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <PaySuccessContent />
    </Suspense>
  )
}

