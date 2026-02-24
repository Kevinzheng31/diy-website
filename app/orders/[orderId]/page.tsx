'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/store/authStore'
import { formatPriceUSD } from '@/utils/price'
import { supabase } from '@/lib/supabaseClient'
import { getStatusText, getStatusColor, type OrderStatus } from '@/utils/orderStatus'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Loader2, ArrowLeft, MapPin, Phone, User, Package, Tag } from 'lucide-react'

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

  // 状态配置：与订单列表页保持一致
  const statusConfig: Record<string, { text: string; className: string }> = {
    'pending': { text: '待处理', className: 'bg-amber-100 text-amber-700 border-amber-200' },
    'paid': { text: '已支付', className: 'bg-blue-100 text-blue-700 border-blue-200' },
    'processing': { text: '处理中', className: 'bg-blue-100 text-blue-700 border-blue-200' },
    'shipped': { text: '已发货', className: 'bg-sky-100 text-sky-700 border-sky-200' },
    'completed': { text: '已完成', className: 'bg-green-100 text-green-700 border-green-200' },
    'cancelled': { text: '已取消', className: 'bg-gray-100 text-gray-500 border-gray-200' },
  }

  // 加载中状态
  if (!isAuthHydrated || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  // 未登录状态（会在 useEffect 中跳转）
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">正在跳转到登录页面...</p>
        </div>
      </div>
    )
  }

  // 错误状态或订单不存在
  if (error || !order) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <Card className="rounded-xl shadow-sm">
            <CardContent className="py-16 text-center">
              <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
              <h1 className="text-xl font-bold text-foreground mb-2">订单不存在</h1>
              <p className="text-muted-foreground mb-6">{error || '抱歉，找不到该订单信息'}</p>
              <Button asChild>
                <Link href="/orders">返回订单列表</Link>
              </Button>
            </CardContent>
          </Card>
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

  // 获取状态配置
  const status = statusConfig[order.status] || { text: order.status, className: '' }

  // 从 specs JSONB 中提取规格信息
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

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        
        {/* 1️⃣ 页面头部：订单状态 + 金额（视觉锚点） */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight mb-4">订单详情</h1>
          <Card className="rounded-xl shadow-sm">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <Badge 
                  variant="secondary"
                  className={`text-sm px-4 py-1.5 font-semibold w-fit ${status.className}`}
                >
                  {status.text}
                </Badge>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground mb-1">订单总额</p>
                  <p className="text-3xl font-bold text-primary">
                    {formatPriceUSD(grandTotal)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          
          {/* 2️⃣ 订单基础信息：弱化显示 */}
          <Card className="rounded-xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                <div>
                  <span className="text-muted-foreground">订单编号：</span>
                  <code className="font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded text-xs">
                    {order.id.slice(0, 8)}...{order.id.slice(-4)}
                  </code>
                </div>
                <div>
                  <span className="text-muted-foreground">下单时间：</span>
                  <span className="text-foreground">{formatDate(order.createdAt)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 3️⃣ 收货信息 */}
          <Card className="rounded-xl shadow-sm">
            <CardContent className="p-5">
              <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                收货信息
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">收货人</p>
                    <p className="text-sm font-medium text-foreground">{order.shippingName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">联系电话</p>
                    <p className="text-sm font-medium text-foreground">{order.shippingPhone}</p>
                  </div>
                </div>
                <div className="sm:col-span-2 flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">收货地址</p>
                    <p className="text-sm font-medium text-foreground">{order.shippingAddress}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 4️⃣ 商品明细列表（核心区域） */}
          <Card className="rounded-xl shadow-sm">
            <CardContent className="p-5">
              <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
                <Package className="h-4 w-4 text-muted-foreground" />
                商品明细
              </h2>
              <div className="space-y-4">
                {order.items.map((item) => {
                  const display = item.display
                  const specText = display?.specs ? getSpecText(display.specs) : null

                  return (
                    <div 
                      key={item.id} 
                      className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      {/* 商品图片 */}
                      <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                        {display?.imageUrl ? (
                          <img
                            src={display.imageUrl}
                            alt={display.name || '商品图片'}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement
                              target.style.display = 'none'
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-6 w-6 text-muted-foreground/50" />
                          </div>
                        )}
                      </div>

                      {/* 商品信息 */}
                      <div className="flex-1 min-w-0">
                        {display?.name ? (
                          <>
                            {display.sourceLabel && (
                              <Badge 
                                variant="secondary" 
                                className="mb-1.5 bg-orange-100 text-orange-700 border-orange-200 text-xs"
                              >
                                <Tag className="h-3 w-3 mr-1" />
                                {display.sourceLabel}
                              </Badge>
                            )}
                            <h3 className="text-sm font-semibold text-foreground line-clamp-2 mb-1">
                              {display.name}
                            </h3>
                            {specText && (
                              <p className="text-xs text-muted-foreground line-clamp-1">
                                {specText}
                              </p>
                            )}
                          </>
                        ) : (
                          <>
                            <h3 className="text-sm font-semibold text-foreground mb-1">
                              商品 ID: {item.productId.slice(0, 8)}...
                            </h3>
                            <p className="text-xs text-muted-foreground">商品信息不可用</p>
                          </>
                        )}
                      </div>

                      {/* 价格信息：单价 × 数量 + 小计 */}
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-muted-foreground mb-1">
                          {formatPriceUSD(item.price)} × {item.quantity}
                        </p>
                        <p className="text-lg font-bold text-primary">
                          {formatPriceUSD(item.subtotal)}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* 5️⃣ 订单金额合计 */}
          <Card className="rounded-xl shadow-sm">
            <CardContent className="p-5">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">商品总价</span>
                  <span className="font-medium text-foreground">{formatPriceUSD(itemsTotal)}</span>
                </div>
                {taxAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">销售税</span>
                    <span className="font-medium text-foreground">{formatPriceUSD(taxAmount)}</span>
                  </div>
                )}
                {shippingFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">运费</span>
                    <span className="font-medium text-foreground">{formatPriceUSD(shippingFee)}</span>
                  </div>
                )}
                
                <Separator className="my-3" />
                
                <div className="flex justify-between items-center">
                  <span className="text-base font-semibold text-foreground">应付总额</span>
                  <span className="text-2xl font-bold text-primary">
                    {formatPriceUSD(grandTotal)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 状态更新提示消息 */}
          {statusMessage && (
            <Card className={`rounded-xl ${
              statusMessage.type === 'success'
                ? 'bg-green-50 border-green-200'
                : 'bg-red-50 border-red-200'
            }`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  {statusMessage.type === 'success' ? (
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                  <p className={`font-medium ${
                    statusMessage.type === 'success' ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {statusMessage.text}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 6️⃣ 操作区：返回订单列表按钮（次级样式） */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button 
              asChild 
              variant="outline" 
              className="flex-1 sm:flex-none"
            >
              <Link href="/orders">
                <ArrowLeft className="h-4 w-4 mr-2" />
                返回订单列表
              </Link>
            </Button>

            {/* 未支付状态：显示支付和取消按钮（保留现有功能） */}
            {order.status === 'pending' && (
              <>
                <Button asChild className="flex-1 sm:flex-none">
                  <Link href={`/checkout/pay?orderId=${order.id}`}>
                    去支付
                  </Link>
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleUpdateStatus('cancelled')}
                  disabled={isUpdatingStatus}
                  className="flex-1 sm:flex-none"
                >
                  {isUpdatingStatus ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      处理中...
                    </>
                  ) : '取消订单'}
                </Button>
              </>
            )}

            {/* 已发货状态：显示确认收货按钮（保留现有功能） */}
            {order.status === 'shipped' && (
              <Button
                onClick={() => handleUpdateStatus('completed')}
                disabled={isUpdatingStatus}
                className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700"
              >
                {isUpdatingStatus ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    处理中...
                  </>
                ) : '确认收货'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
