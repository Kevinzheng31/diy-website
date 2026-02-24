'use client'

import { useEffect, useState, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/store/authStore'
import { formatPriceUSD } from '@/utils/price'
import { supabase } from '@/lib/supabaseClient'
import type { Session } from '@supabase/supabase-js'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Loader2, Package, Copy, Check } from 'lucide-react'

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

  // 状态配置：文本、颜色样式
  const statusConfig: Record<string, { text: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className: string }> = {
    'pending': { text: '待处理', variant: 'secondary', className: 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200' },
    'paid': { text: '已支付', variant: 'secondary', className: 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200' },
    'processing': { text: '处理中', variant: 'secondary', className: 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200' },
    'shipped': { text: '已发货', variant: 'secondary', className: 'bg-sky-100 text-sky-700 hover:bg-sky-100 border-sky-200' },
    'completed': { text: '已完成', variant: 'secondary', className: 'bg-green-100 text-green-700 hover:bg-green-100 border-green-200' },
    'cancelled': { text: '已取消', variant: 'secondary', className: 'bg-gray-100 text-gray-500 hover:bg-gray-100 border-gray-200' },
  }

  // 复制订单编号的状态
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null)

  const handleCopyOrderId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId)
      setCopiedOrderId(orderId)
      setTimeout(() => setCopiedOrderId(null), 2000)
    } catch (err) {
      console.error('复制失败:', err)
    }
  }

  // 【修复 1】如果认证状态还未初始化完成，显示加载中
  if (!isAuthHydrated) {
    console.log('[Orders Render] 分支: !isAuthHydrated，显示加载中')
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  // 【修复 2】如果未登录，显示跳转提示
  if (!currentUser) {
    console.log('[Orders Render] 分支: !currentUser，显示跳转提示')
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">正在跳转到登录页面...</p>
        </div>
      </div>
    )
  }

  // 【修复 3】加载中状态
  if (isLoading) {
    console.log('[Orders Render] 分支: isLoading = true，显示加载中')
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">正在加载订单...</p>
        </div>
      </div>
    )
  }

  // 错误状态
  if (error) {
    console.log('[Orders Render] 分支: 有错误，显示错误信息')
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight mb-6">我的订单</h1>
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="py-6">
              <p className="text-amber-800 mb-4">{error}</p>
              <Button
                variant="outline"
                onClick={() => {
                  setError(null)
                  setIsLoading(true)
                  isFetchingRef.current = false
                  window.location.reload()
                }}
                className="border-amber-300 text-amber-700 hover:bg-amber-100"
              >
                刷新页面
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // 【修复 5】正常渲染
  console.log('[Orders Render] 分支: 正常渲染，orders.length =', orders.length)
  
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <h1 className="text-2xl font-bold tracking-tight mb-6">我的订单</h1>

        {orders.length === 0 ? (
          // 空状态
          <Card className="rounded-xl shadow-sm">
            <CardContent className="py-16 text-center">
              <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
              <p className="text-lg font-medium text-foreground mb-2">您还没有订单</p>
              <p className="text-muted-foreground mb-6">去逛逛商品吧</p>
              <Button asChild>
                <Link href="/">去购物</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          // 订单列表 - 卡片化展示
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

              const status = statusConfig[order.status] || { 
                text: order.status, 
                variant: 'outline' as const, 
                className: '' 
              }

              return (
                <Card 
                  key={order.id} 
                  className="rounded-xl shadow-sm hover:shadow-md transition-shadow"
                >
                  <CardContent className="p-5">
                    {/* 顶部区域：状态 + 金额 */}
                    <div className="flex items-center justify-between mb-4">
                      <Badge 
                        variant={status.variant}
                        className={`font-medium ${status.className}`}
                      >
                        {status.text}
                      </Badge>
                      <span className="text-xl font-bold text-foreground">
                        {formatPriceUSD(order.total_amount || 0)}
                      </span>
                    </div>

                    {/* 中部信息区 */}
                    <div className="space-y-2 mb-4">
                      {/* 订单编号 - 可复制 */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">订单编号</span>
                        <code className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          {order.id.slice(0, 8)}...
                        </code>
                        <button
                          onClick={() => handleCopyOrderId(order.id)}
                          className="text-muted-foreground hover:text-foreground transition-colors"
                          title="复制完整订单编号"
                        >
                          {copiedOrderId === order.id ? (
                            <Check className="h-3.5 w-3.5 text-green-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      {/* 下单时间 + 收货人 */}
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                        <div>
                          <span className="text-muted-foreground">下单时间：</span>
                          <span className="text-foreground">{formattedDate}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">收货人：</span>
                          <span className="text-foreground">{order.shipping_name}</span>
                        </div>
                      </div>
                    </div>

                    {/* 底部操作区 */}
                    <div className="pt-3 border-t">
                      <Button asChild className="w-full sm:w-auto">
                        <Link href={`/orders/${order.id}`}>
                          查看详情
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
