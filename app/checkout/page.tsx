'use client'

// 强制动态渲染，避免构建时预渲染导致 useSearchParams() 报错
export const dynamic = 'force-dynamic'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useOrder } from '@/store/orderStore'
import { useAuth } from '@/store/authStore'
import { getBuildById } from '@/data/recommendedBuilds'
import { cartIdToBuildId, isBuildCartId, isCustomBuildCartId } from '@/utils/buildCartMapping'
import { getCustomBuild } from '@/utils/customBuildStorage'
import { loadProducts } from '@/utils/productLoader'
import { NormalizedProduct } from '@/types/product'
import { getOrderDraft } from '@/utils/orderDraftStorage'
import { getPartTypeName } from '@/types/buildConfig'
import { TAX_RATE, getTaxRatePercent } from '@/config/tax'
import { formatPriceUSD } from '@/utils/price'
import type { Part } from '@/data/parts'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'

// 类型保护函数：判断是否为 NormalizedProduct 类型（用于区分 Part）
function isNormalizedProduct(p: Part | NormalizedProduct): p is NormalizedProduct {
  return 'currentPrice' in p && ('name' in p || 'brand' in p)
}

interface FormData {
  name: string
  phone: string
  address: string
  note: string
}

interface FormErrors {
  name?: string
  phone?: string
  address?: string
}

// 提取使用 useSearchParams 的子组件
function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const mode = searchParams.get('mode')
  const isBuildMode = mode === 'build'

  const { items, isHydrated, clearCart } = useCart()
  const { createOrder, isHydrated: isOrderHydrated } = useOrder()
  const { currentUser, isHydrated: isAuthHydrated } = useAuth()
  const [products, setProducts] = useState<Map<string, NormalizedProduct>>(new Map())
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const [formData, setFormData] = useState<FormData>({
    name: '',
    phone: '',
    address: '',
    note: ''
  })

  // 加载产品数据（从数据库或 mock 数据）
  useEffect(() => {
    if (!isHydrated || items.length === 0 || isBuildMode) {
      setIsLoadingProducts(false)
      return
    }

    async function fetchProducts() {
      try {
        setIsLoadingProducts(true)
        // 提取所有普通商品ID（排除整机配置）
        const productIds = items
          .filter(item => !isBuildCartId(item.id) && !isCustomBuildCartId(item.id))
          .map(item => item.id)

        if (productIds.length > 0) {
          // 批量加载产品
          const loadedProducts = await loadProducts(productIds)
          // 使用字符串键，因为 ID 可能是字符串或数字
          const productMap = new Map<string, NormalizedProduct>()
          loadedProducts.forEach(p => {
            productMap.set(String(p.id), p)
          })
          setProducts(productMap)
        }
      } catch (error) {
        console.error('Failed to load products:', error)
      } finally {
        setIsLoadingProducts(false)
      }
    }

    fetchProducts()
  }, [items, isHydrated, isBuildMode])
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string>('')

  // 如果还未加载完成，显示加载状态
  if (!isHydrated || !isOrderHydrated || !isAuthHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 如果未登录，跳转到登录页
  if (!currentUser) {
    const redirectUrl = encodeURIComponent('/checkout' + (isBuildMode ? '?mode=build' : ''))
    router.push(`/login?redirect=${redirectUrl}`)
    return null
  }

  // 如果是 build 模式，检查 orderDraft
  if (isBuildMode) {
    const orderDraft = getOrderDraft()
    if (!orderDraft || orderDraft.paid) {
      // 如果没有 orderDraft 或已支付，跳转到装机中心
      router.push('/build-center/custom')
      return null
    }
  } else {
    // 普通模式：如果购物车为空，跳转到购物车页面
    if (items.length === 0) {
      router.push('/cart')
      return null
    }
  }

  // 根据模式获取订单项
  // build 模式：从 orderDraft 读取
  // 普通模式：从购物车读取
  const cartItemsWithProducts = isBuildMode
    ? (() => {
        const orderDraft = getOrderDraft()
        if (!orderDraft) return []
        
        // 将 orderDraft 转换为订单项格式，保留配件类型信息
        const partsWithType = [
          { part: orderDraft.items.cpu, type: 'cpu' as const },
          { part: orderDraft.items.gpu, type: 'gpu' as const },
          { part: orderDraft.items.motherboard, type: 'motherboard' as const },
          { part: orderDraft.items.memory, type: 'memory' as const },
          { part: orderDraft.items.storage, type: 'storage' as const },
          { part: orderDraft.items.psu, type: 'psu' as const },
          { part: orderDraft.items.case, type: 'case' as const }
        ].filter(item => item.part !== null)
        
        return partsWithType.map(item => ({
          type: 'product' as const,
          product: item.part!,
          quantity: 1,
          partType: item.type // 保留配件类型信息，用于显示
        }))
      })()
    : items
      .map((item) => {
        // 检查是否是推荐整机配置
        if (isBuildCartId(item.id)) {
          const buildId = cartIdToBuildId(item.id)
          if (buildId) {
            const build = getBuildById(buildId)
            return build ? { type: 'build' as const, build, quantity: item.quantity } : null
          }
          return null
        }
        // 检查是否是自定义装机配置（只处理数字 ID）
        if (isCustomBuildCartId(item.id)) {
          if (typeof item.id === 'number') {
            const customBuild = getCustomBuild(item.id)
            return customBuild ? { type: 'customBuild' as const, customBuild, quantity: item.quantity } : null
          }
          return null
        }
        // 普通商品 - 从加载的产品Map中获取（使用字符串键）
        const product = products.get(String(item.id))
        return product ? { type: 'product' as const, product, quantity: item.quantity } : null
      })
      .filter((item): item is (
        | { type: 'product'; product: NormalizedProduct; quantity: number }
        | { type: 'build'; build: NonNullable<ReturnType<typeof getBuildById>>; quantity: number }
        | { type: 'customBuild'; customBuild: NonNullable<ReturnType<typeof getCustomBuild>>; quantity: number }
      ) => item !== null)

  // 计算商品总价（所有类型的商品）
  const itemsTotal = isBuildMode
    ? (() => {
        const orderDraft = getOrderDraft()
        return orderDraft ? orderDraft.items.totalPrice : 0
      })()
    : cartItemsWithProducts.reduce((total, item) => {
        if (item.type === 'product' && item.product) {
          // 使用类型保护函数进行类型缩小
          if (isNormalizedProduct(item.product)) {
            // TypeScript 现在知道 item.product 是 NormalizedProduct 类型
            return total + item.product.currentPrice * item.quantity
          } else {
            // TypeScript 现在知道 item.product 是 Part 类型
            return total + item.product.price * item.quantity
          }
        }
        
        if (item.type === 'build' && item.build) {
          return total + item.build.totalPrice * item.quantity
        }
        
        if (item.type === 'customBuild' && item.customBuild) {
          return total + item.customBuild.price * item.quantity
        }
        
        return total
      }, 0)
    

  // 计算销售税（确保不为负数或 NaN）
  const taxAmount = Math.max(0, Number((itemsTotal * TAX_RATE).toFixed(2)))
  
  // 运费
  const shippingFee = 15 // 固定运费
  
  // 应付总额（确保不为负数或 NaN）
  const grandTotal = Math.max(0, Number((itemsTotal + taxAmount + shippingFee).toFixed(2)))

  // 表单验证
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    // 验证姓名
    if (!formData.name.trim()) {
      newErrors.name = '请输入收货人姓名'
    }

    // 验证电话
    if (!formData.phone.trim()) {
      newErrors.phone = '请输入联系电话'
    } else if (!/^\d{10,11}$/.test(formData.phone)) {
      newErrors.phone = '请输入10-11位数字的电话号码'
    }

    // 验证地址
    if (!formData.address.trim()) {
      newErrors.address = '请输入收货地址'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // 处理表单输入
  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // 清除该字段的错误
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  // 生成订单编号
  const generateOrderId = (): string => {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
    return `ORD${timestamp}${random}`
  }

  // 创建订单到服务器（调用后端 API）
  const createOrderOnServer = async (): Promise<{ success: boolean; orderId?: string; error?: string }> => {
    try {
      // 1. 刷新 session 以获取最新的 token（避免使用过期的 token）
      // 说明：getSession() 只是从 localStorage 读取，可能返回过期的 token
      // refreshSession() 会主动向服务器请求新的 token，确保 token 是有效的
      const { data, error } = await supabase.auth.refreshSession()

      // 调试日志：检查 refreshSession 的结果
      console.log('[DEBUG] refreshSession result:', {
        hasSession: !!data?.session,
        accessTokenPreview: data?.session?.access_token?.substring(0, 12) + '...',
        expiresAt: data?.session?.expires_at,
        expiresAtDate: data?.session?.expires_at ? new Date(data?.session.expires_at * 1000).toISOString() : null,
        now: Math.floor(Date.now() / 1000),
        nowDate: new Date().toISOString(),
        isExpired: data?.session?.expires_at ? Math.floor(Date.now() / 1000) > data.session.expires_at : null,
        error: error?.message || null
      })

      if (error || !data.session) {
        return {
          success: false,
          error: '请重新登录'
        }
      }

      // 2. 从刷新后的 session 中读取 access_token 和 refresh_token
      const accessToken = data.session.access_token
      // refresh_token 暂时保留，但不传给 API（API 当前不使用 refresh_token）
      const refreshToken = data.session.refresh_token

      // 3. 准备订单项数据（只处理普通商品，API 只支持 product_id 为 string 的商品）
      const apiItems = cartItemsWithProducts
        .filter(item => item.type === 'product') // 只处理普通商品
        .map(item => {
          if (item.type === 'product') {
            const price = isNormalizedProduct(item.product)
              ? item.product.currentPrice
              : item.product.price
            return {
              product_id: String(item.product.id), // API 要求 product_id 为 string
              quantity: item.quantity,
              price_each: price
            }
          }
          return null
        })
        .filter((item): item is { product_id: string; quantity: number; price_each: number } => item !== null)

      // 如果过滤后没有商品（说明只有 build 或 customBuild），提示用户
      if (apiItems.length === 0 && cartItemsWithProducts.length > 0) {
        return {
          success: false,
          error: '当前订单包含整机配置，暂不支持在线下单，请使用普通商品'
        }
      }

      if (apiItems.length === 0) {
        return {
          success: false,
          error: '购物车为空，无法创建订单'
        }
      }

      // 4. 向后端发送请求
      // 调试日志：检查发送的 token
      console.log('[DEBUG] sending fetch with token:', {
        headerTokenPreview: accessToken?.substring(0, 20) + '...',
        tokenLength: accessToken?.length || 0,
        itemsCount: apiItems.length
      })

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          items: apiItems,
          shipping_name: formData.name.trim(),
          shipping_phone: formData.phone.trim(),
          shipping_address: formData.address.trim(),
        })
      })

      // 5. 解析响应
      const result = await response.json()

      // 根据状态码处理响应
      if (response.status === 200 || response.status === 201) {
        // 成功
        return {
          success: true,
          orderId: result.orderId || result.order_id  // 优先使用 orderId，兼容 order_id
        }
      } else if (response.status === 401) {
        // 401 未授权
        return {
          success: false,
          error: '登录已过期，请重新登录'
        }
      } else {
        // 其他错误
        return {
          success: false,
          error: result.message || '创建订单失败，请稍后再试'
        }
      }
    } catch (error) {
      console.error('创建订单失败:', error)
      return {
        success: false,
        error: '网络错误，请检查网络连接后重试'
      }
    }
  }

  // 处理提交订单
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // 验证表单
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)
    setSubmitError('') // 清除之前的错误

    try {
      // 调用后端 API 创建订单
      const result = await createOrderOnServer()

      if (result.success && result.orderId) {
        // 成功：清空购物车
        if (!isBuildMode) {
          clearCart()
        }

        // 跳转到订单成功页面，传递订单编号和总价
        router.push(`/order-success?orderId=${result.orderId}&total=${grandTotal}`)
      } else {
        // 失败：显示错误信息
        const errorMessage = result.error || '创建订单失败，请稍后再试'
        setSubmitError(errorMessage)

        // 如果是 401 错误，跳转到登录页
        if (errorMessage.includes('登录') || errorMessage.includes('过期')) {
          setTimeout(() => {
            router.push('/login?redirect=' + encodeURIComponent('/checkout' + (isBuildMode ? '?mode=build' : '')))
          }, 2000) // 2秒后跳转，让用户看到错误提示
        }
      }
    } catch (error) {
      console.error('提交订单异常:', error)
      setSubmitError('提交订单时发生错误，请稍后再试')
    } finally {
      setIsSubmitting(false)
    }
  }

  // 检查表单是否有效
  const isFormValid = formData.name.trim() !== '' &&
    formData.phone.trim() !== '' &&
    /^\d{10,11}$/.test(formData.phone) &&
    formData.address.trim() !== ''

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">结算</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：收货信息表单 */}
            <div className="lg:col-span-2 space-y-6">
              {/* 错误提示 */}
              {submitError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-600">{submitError}</p>
                </div>
              )}

              {/* 收货信息 */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">收货信息</h2>
                
                <div className="space-y-4">
                  {/* 姓名 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      收货人姓名 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.name ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="请输入收货人姓名"
                    />
                    {errors.name && (
                      <p className="mt-1 text-sm text-red-500">{errors.name}</p>
                    )}
                  </div>

                  {/* 电话 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      联系电话 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.phone ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="请输入10-11位电话号码"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-sm text-red-500">{errors.phone}</p>
                    )}
                  </div>

                  {/* 收货地址 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      收货地址 <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      rows={3}
                      className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.address ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="请输入详细收货地址"
                    />
                    {errors.address && (
                      <p className="mt-1 text-sm text-red-500">{errors.address}</p>
                    )}
                  </div>

                  {/* 备注 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      备注（可选）
                    </label>
                    <textarea
                      value={formData.note}
                      onChange={(e) => handleInputChange('note', e.target.value)}
                      rows={2}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="如有特殊要求，请在此填写"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 右侧：订单摘要 */}
            <div className="lg:col-span-1">
              <div className="bg-white border border-gray-200 rounded-lg p-6 sticky top-4">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">订单摘要</h2>

                {/* 商品列表 */}
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {cartItemsWithProducts.map((item, index) => {
                    if (item.type === 'product') {
                      // build 模式下显示配件类型（仅在 build 模式下存在）
                      const partType = isBuildMode && 'partType' in item ? (item as any).partType : null
                      return (
                        <div key={`product-${item.product.id}`} className="flex items-center gap-3 text-sm">
                          <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                            <div
                              className="w-full h-full bg-cover bg-center"
                              style={{ backgroundImage: `url(${item.product.image})` }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            {partType && (
                              <p className="text-xs text-gray-500 mb-0.5">{getPartTypeName(partType)}</p>
                            )}
                            <p className="font-medium text-gray-900 truncate">{item.product.name}</p>
                            <p className="text-gray-600">x{item.quantity}</p>
                          </div>
                          <p className="font-semibold text-gray-900">
                            {formatPriceUSD(
                              (isNormalizedProduct(item.product)
                                ? item.product.currentPrice
                                : item.product.price) * item.quantity
                            )}
                          </p>
                        </div>
                      )
                    } else if (item.type === 'build') {
                      return (
                        <div key={`build-${item.build.id}`} className="flex items-center gap-3 text-sm">
                          <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                            <div
                              className="w-full h-full bg-cover bg-center"
                              style={{ backgroundImage: `url(${item.build.image})` }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{item.build.name}</p>
                            <p className="text-gray-600">x{item.quantity}</p>
                          </div>
                          <p className="font-semibold text-gray-900">
                            {formatPriceUSD(item.build.totalPrice * item.quantity)}
                          </p>
                        </div>
                      )
                    } else {
                      return (
                        <div key={`customBuild-${item.customBuild.id}`} className="flex items-center gap-3 text-sm">
                          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded overflow-hidden flex-shrink-0 flex items-center justify-center">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{item.customBuild.name}</p>
                            <p className="text-gray-600">x{item.quantity}</p>
                          </div>
                          <p className="font-semibold text-gray-900">
                            {formatPriceUSD(item.customBuild.price * item.quantity)}
                          </p>
                        </div>
                      )
                    }
                  })}
                </div>

                {/* 价格汇总 */}
                <div className="border-t border-gray-200 pt-4 space-y-2">
                  <div className="flex justify-between text-gray-600">
                    <span>商品总价</span>
                    <span>{formatPriceUSD(itemsTotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>销售税（{getTaxRatePercent()}%）</span>
                    <span>{formatPriceUSD(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>运费</span>
                    <span>{formatPriceUSD(shippingFee)}</span>
                  </div>
                  <div className="border-t border-gray-200 pt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-gray-900">应付总额</span>
                      <span className="text-2xl font-bold text-red-600">
                        {formatPriceUSD(grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 提交订单按钮 */}
                <button
                  type="submit"
                  disabled={!isFormValid || isSubmitting}
                  className={`w-full mt-6 px-6 py-3 rounded-lg font-semibold transition-colors ${
                    isFormValid && !isSubmitting
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {isSubmitting ? '正在提交订单...' : '提交订单'}
                </button>

                {isBuildMode ? (
                  <Link
                    href="/build-center/custom"
                    className="block mt-4 text-center text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    返回装机中心
                  </Link>
                ) : (
                  <Link
                    href="/cart"
                    className="block mt-4 text-center text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    返回购物车
                  </Link>
                )}
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

// 主组件，用 Suspense 包裹使用 useSearchParams 的子组件
export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  )
}

