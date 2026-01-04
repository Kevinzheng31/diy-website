'use client'

import { useEffect, useState, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/store/authStore'
import { formatPriceUSD } from '@/utils/price'
import { supabase } from '@/lib/supabaseClient'
import type { Session } from '@supabase/supabase-js'

// 订单数据类型（从 API 返回）
interface Order {
  id: string
  status: string
  total_amount: number
  created_at: string
  shipping_name: string
  shipping_phone: string
  shipping_address: string
}

export default function OrdersPage() {
  const router = useRouter()
  // 【修复】使用 useMemo 稳定 authStore 的订阅，避免不必要的重新渲染
  // 只读取必要的字段，使用 useMemo 确保引用稳定
  // 注意：由于 Context API 的限制，我们仍然会订阅整个 context
  // 但通过 useMemo 可以避免不必要的重新渲染，只要值没有实际变化
  const authContext = useAuth()
  const currentUser = useMemo(() => authContext.currentUser, [authContext.currentUser?.id, authContext.currentUser?.email])
  const isAuthHydrated = useMemo(() => authContext.isHydrated, [authContext.isHydrated])
  
  const [orders, setOrders] = useState<Order[]>([])
  // 【修复】isLoading 初始值改为 false，只在真正需要加载数据时设置为 true
  // 原因：如果初始值为 true，但在 useEffect 中提前 return，isLoading 永远不会被重置为 false
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // 【修复】使用 session 状态来跟踪实际的认证状态
  // 避免依赖 authStore 的状态变化导致组件重新挂载
  const [session, setSession] = useState<Session | null>(null)
  const [sessionAccessToken, setSessionAccessToken] = useState<string | null>(null)
  
  // 使用 ref 防止重复请求和组件卸载后的状态更新
  const isFetchingRef = useRef(false)
  const isMountedRef = useRef(true)

  // 组件卸载时标记
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // 【修复】直接从 supabase 获取 session，避免依赖 authStore 的状态变化
  // 只在 session.access_token 变化时更新，而不是依赖整个 context
  useEffect(() => {
    let mounted = true

    async function getSession() {
      const { data: { session: currentSession } } = await supabase.auth.getSession()
      if (mounted) {
        setSession(currentSession)
        setSessionAccessToken(currentSession?.access_token || null)
      }
    }

    getSession()

    // 监听 session 变化，但只更新 access_token
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession)
        setSessionAccessToken(newSession?.access_token || null)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, []) // 只运行一次，不依赖任何外部状态

  // 如果未登录，跳转到登录页面
  useEffect(() => {
    if (isAuthHydrated && !currentUser) {
      router.push('/login')
    }
  }, [isAuthHydrated, currentUser, router])

  // 【修复】获取订单列表 - 只依赖 session.access_token
  // 不再依赖 authStore 的状态，避免因为 store 变化导致组件重新挂载
  useEffect(() => {
    // 如果没有 session 或没有 access_token，不执行请求
    if (!sessionAccessToken) {
      // 如果 session 已确认（isAuthHydrated）但没有 token，说明确实未登录
      if (isAuthHydrated && !session) {
        setIsLoading(false)
      }
      return
    }

    // 如果正在请求中，不重复请求（防止重复调用）
    if (isFetchingRef.current) {
      return
    }

    async function fetchOrders() {
      // 【修复】确保请求锁和 loading 状态都在 try-finally 保护下
      // 原因：所有代码路径（包括所有 return）都必须经过 finally，确保状态被重置
      if (!isMountedRef.current) {
        console.warn('[Orders Page] 组件已卸载，跳过 fetchOrders')
        return
      }

      setIsLoading(true)
      setError(null)
      isFetchingRef.current = true

      try {
        // 使用已缓存的 accessToken，避免重复获取 session
        const accessToken = sessionAccessToken
        console.log('[Orders Page] 开始获取订单列表, accessToken 长度:', accessToken?.length || 0)

        if (!accessToken) {
          console.error('[Orders Page] 没有 access token')
          if (isMountedRef.current) {
            setError('获取订单失败，请刷新页面重试')
          }
          return
        }

        console.log('[Orders Page] 开始调用 API /api/orders')

        // 调用 API 获取订单列表
        const response = await fetch('/api/orders', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        })

        console.log('[Orders Page] API 响应状态:', response.status)

        const result = await response.json()

        console.log('[Orders Page] API 响应数据:', {
          success: result.success,
          ordersCount: result.orders?.length || 0
        })

        // 处理 401 错误但不触发退出登录
        // 原因：401 可能是 token 过期但 refresh token 还有效，应该由 Supabase 自动刷新
        // 只有真正的认证失败才需要用户重新登录
        if (response.status === 401) {
          console.warn('[Orders Page] API 返回 401，但不清除 session（可能是临时 token 问题）')
          if (isMountedRef.current) {
            setError('获取订单失败，请刷新页面重试')
          }
          return // 这个 return 在 try 块中，会执行 finally
        }

        if (!response.ok || !result.success) {
          throw new Error(result.message || '获取订单列表失败')
        }

        // 成功获取订单
        const ordersData = result.orders || []
        console.log('[Orders Page] 成功获取订单，数量:', ordersData.length)
        console.log('[Orders Page] 订单数据详情:', ordersData)
        
        if (isMountedRef.current) {
          // 【修复】确保状态更新正确执行
          // 先设置订单数据，再清除错误，最后在 finally 中设置 isLoading = false
          setOrders(ordersData)
          setError(null)
          console.log('[Orders Page] 状态已更新: setOrders 调用完成, ordersCount =', ordersData.length)
        } else {
          console.warn('[Orders Page] 组件已卸载，跳过状态更新')
        }
      } catch (err) {
        console.error('[Orders Page] 获取订单列表失败:', err)
        // 错误处理：不触发退出登录，只显示错误
        // 原因：网络错误、服务器错误等不应该导致用户被退出登录
        if (isMountedRef.current) {
          setError(err instanceof Error ? err.message : '获取订单列表失败，请稍后重试')
        }
      } finally {
        // 【修复点 3】finally 块确保无论成功还是失败，状态都会被重置
        // 原因：这是防止页面卡在"加载中"的关键保障
        // 注意：setIsLoading(false) 应该在 setOrders 之后执行，但它们在同一个渲染周期中
        // React 会自动批处理状态更新，所以顺序不会导致问题
        console.log('[Orders Page] 请求完成，重置 isLoading = false')
        if (isMountedRef.current) {
          setIsLoading(false)
          console.log('[Orders Page] 状态已重置: isLoading = false')
        } else {
          console.warn('[Orders Page] 组件已卸载，跳过状态重置')
        }
        isFetchingRef.current = false // 【修复点 4】请求锁也必须在 finally 中重置
      }
    }

    fetchOrders()
  }, [sessionAccessToken]) // 【修复】只依赖 session.access_token，不依赖 authStore 状态

  // 【修复】添加渲染日志，确保能看到每次渲染时的状态
  // 特别关注 isLoading 和 orders 的值，确认状态更新是否正确
  console.log('[Orders Render]', {
    isLoading,
    ordersLength: orders?.length || 0,
    isAuthHydrated,
    hasCurrentUser: !!currentUser,
    hasError: !!error,
    ordersData: orders // 输出完整的 orders 数组以便调试
  })

  // 【修复 1】如果认证状态还未初始化完成，显示加载中
  // 不要过早判断 session，避免触发 not-found
  // 这是最优先的判断，确保在 auth hydrate 完成前不进行任何其他判断
  if (!isAuthHydrated) {
    console.log('[Orders Render] 分支: !isAuthHydrated，显示加载中')
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 【修复 2】如果未登录，使用 router.replace 跳转到登录页面
  // 不要返回 null，避免 Next.js 认为应该渲染 404 (not-found)
  // 只有在 isHydrated = true 之后才判断 currentUser
  // 如果未登录，跳转逻辑已经在 useEffect 中处理，这里只显示提示信息
  if (!currentUser) {
    console.log('[Orders Render] 分支: !currentUser，显示跳转提示')
    // useEffect 中已经处理了跳转，这里只显示等待跳转的提示
    // 不要返回 null，避免触发 not-found
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">正在跳转到登录页面...</p>
      </div>
    )
  }

  // 【修复 3】明确区分 isLoading（请求中）和 orders.length === 0（请求成功但没有数据）
  // 禁止使用 !orders.length 来判断是否加载中
  // 只使用 isLoading 来判断是否正在加载
  if (isLoading) {
    console.log('[Orders Render] 分支: isLoading = true，显示加载中')
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 【修复 4】如果不在加载中且没有错误，应该显示内容
  // 即使是空列表也应该显示空状态，而不是加载中
  // 如果 orders.length === 0 且 !isLoading，说明请求成功但没有数据，显示空状态

  // 错误状态（但不跳转登录，只显示错误）
  if (error) {
    console.log('[Orders Render] 分支: 有错误，显示错误信息')
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">我的订单</h1>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <p className="text-yellow-800 mb-4">{error}</p>
            <button
              onClick={() => {
                setError(null)
                setIsLoading(true)
                isFetchingRef.current = false // 重置请求锁，允许重新请求
                // 触发重新请求（通过改变依赖项或直接调用）
                window.location.reload()
              }}
              className="px-6 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
            >
              刷新页面
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 【修复 5】正常渲染：不在加载中，没有错误，显示订单列表或空状态
  // 这里不再判断 orders.length，因为已经在上面区分了 isLoading 和空列表
  console.log('[Orders Render] 分支: 正常渲染，orders.length =', orders.length)
  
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
              const orderDate = new Date(order.created_at)
              const formattedDate = orderDate.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
              })

              // 状态显示文本
              const statusText: Record<string, string> = {
                'pending': '待处理',
                'paid': '已支付',
                'processing': '处理中',
                'shipped': '已发货',
                'completed': '已完成',
                'cancelled': '已取消'
              }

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
                        <span className="text-gray-600 font-mono text-sm">{order.id}</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="text-gray-500">下单时间：</span>
                          <span className="font-medium">{formattedDate}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">订单状态：</span>
                          <span className="font-medium">{statusText[order.status] || order.status}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">收货人：</span>
                          <span className="font-medium">{order.shipping_name}</span>
                        </div>
                      </div>
                    </div>

                    {/* 订单金额和操作 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm text-gray-600 mb-1">订单金额</p>
                        <p className="text-2xl font-bold text-red-600">
                          {formatPriceUSD(order.total_amount || 0)}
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
