'use client'

// 强制动态渲染，避免构建时预渲染导致 useSearchParams() 报错
export const dynamic = 'force-dynamic'

import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState, Suspense } from 'react'
import { formatPriceUSD } from '@/utils/price'

// 提取使用 useSearchParams 的子组件
function OrderSuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [orderId, setOrderId] = useState<string | null>(null)
  const [total, setTotal] = useState<string | null>(null)

  useEffect(() => {
    const id = searchParams.get('orderId')
    const totalPrice = searchParams.get('total')
    
    if (!id || !totalPrice) {
      // 如果缺少参数，跳转到首页
      router.push('/')
      return
    }

    setOrderId(id)
    setTotal(totalPrice)
  }, [searchParams, router])

  if (!orderId || !total) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">下单成功 🎉</h1>
            <p className="text-gray-600">您的订单已成功提交，我们将尽快为您处理</p>
          </div>

          {/* 订单信息 */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">订单信息</h2>
            <div className="space-y-3">
              <div className="py-2 border-b border-gray-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-gray-600">订单编号</span>
                  <span className="font-semibold text-gray-900 font-mono text-sm">{orderId}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">（该编号与数据库订单ID一致）</p>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">订单金额</span>
                <span className="text-2xl font-bold text-red-600">
                  {formatPriceUSD(parseFloat(total))}
                </span>
              </div>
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
              href={`/orders/${orderId}`}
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
export default function OrderSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <OrderSuccessContent />
    </Suspense>
  )
}

