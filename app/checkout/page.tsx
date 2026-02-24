'use client'

// 强制动态渲染，避免构建时预渲染导致 useSearchParams() 报错
export const dynamic = 'force-dynamic'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCart, CartItem } from '@/store/cartStore'
import { useOrder } from '@/store/orderStore'
import { useAuth } from '@/store/authStore'
import { getOrderDraft } from '@/utils/orderDraftStorage'
import { getPartTypeName } from '@/types/buildConfig'
import { TAX_RATE, getTaxRatePercent } from '@/config/tax'
import { formatPriceUSD } from '@/utils/price'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { ActionButton } from '@/components/ui/action-button'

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
  const [formData, setFormData] = useState<FormData>({
    name: '',
    phone: '',
    address: '',
    note: ''
  })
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

  // 根据模式获取订单项（统一SKU抽象，完全使用CartItem的display快照）
  // build 模式：从 orderDraft 读取（build模式暂不支持，保留原有逻辑）
  // 普通模式：直接使用CartItem结构
  const checkoutItems: Array<{
    cartItem: CartItem
    partType?: Parameters<typeof getPartTypeName>[0]
  }> = isBuildMode
    ? (() => {
        // build模式暂不支持统一SKU抽象，保持原有逻辑
        const orderDraft = getOrderDraft()
        if (!orderDraft) return []
        
        // build模式下，需要从orderDraft构建CartItem结构
        // 这里保持原有逻辑，但不依赖products查询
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
          cartItem: {
            sku_type: 'product' as const,
            sku_id: item.part!.id,
            quantity: 1,
            price_each: item.part!.price,
            selected: true,
            display: {
              name: item.part!.name,
              image_url: item.part!.image,
              specs: item.part!.specs,
              source_label: undefined
            }
          },
          partType: item.type
        }))
      })()
    : items
      .filter((item): item is CartItem => {
        // 验证CartItem结构完整性（必须包含display.name和price_each）
        if (!item.display || !item.display.name || typeof item.display.name !== 'string' || item.display.name.trim() === '') {
          console.error('[Checkout] Invalid display.name in cart item:', item)
          return false
        }
        if (!item.price_each || item.price_each <= 0 || !Number.isFinite(item.price_each)) {
          console.error('[Checkout] Invalid price_each in cart item:', item)
          return false
        }
        if (!item.quantity || item.quantity < 1 || !Number.isInteger(item.quantity)) {
          console.error('[Checkout] Invalid quantity in cart item:', item)
          return false
        }
        return true
      })
      .map(cartItem => ({
        cartItem
      }))

  // 计算商品总价（完全使用CartItem的price_each）
  const itemsTotal = isBuildMode
    ? (() => {
        const orderDraft = getOrderDraft()
        return orderDraft ? orderDraft.items.totalPrice : 0
      })()
    : checkoutItems.reduce((total, { cartItem }) => {
        return total + cartItem.price_each * cartItem.quantity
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

      // 3. 订单创建前一致性验证（交易级校验规则，不依赖表查询）
      // 仅校验：sku_type, sku_id, quantity, price_each, display.name
      // P0修复：添加库存检查（需要查询数据库验证商品可售状态）
      const validationErrors: string[] = []
      
      // P0修复：检查商品库存和状态（只检查product和super_deal类型）
      const productItems = items.filter(item => item.sku_type === 'product' || item.sku_type === 'super_deal')
      if (productItems.length > 0) {
        try {
          // 批量查询商品库存和状态
          const productIds = productItems.map(item => String(item.sku_id))
          const { data: productsData, error: productsError } = await supabase
            .from('products')
            .select('id, status, stock')
            .in('id', productIds)
          
          if (productsError) {
            console.error('[Checkout] 查询商品库存失败:', productsError)
            validationErrors.push('无法验证商品库存，请稍后重试')
          } else if (productsData) {
            // 创建商品ID到商品信息的映射
            const productMap = new Map(productsData.map((p: any) => [String(p.id), p]))
            
            // 检查每个商品的库存和状态
            for (const item of productItems) {
              const productId = String(item.sku_id)
              const product = productMap.get(productId)
              
              if (!product) {
                validationErrors.push(`商品 ${item.display?.name || productId} 不存在或已下架`)
                continue
              }
              
              // P0修复：检查商品上架状态（status = 'active'）
              if (product.status !== 'active') {
                validationErrors.push(`商品 ${item.display?.name || productId} 已下架，无法购买`)
                continue
              }
              
              if (!product.stock || product.stock <= 0) {
                validationErrors.push(`商品 ${item.display?.name || productId} 库存不足，无法购买`)
                continue
              }
              
              // 检查购买数量是否超过库存
              if (item.quantity > product.stock) {
                validationErrors.push(`商品 ${item.display?.name || productId} 库存不足（仅剩 ${product.stock} 件，需要 ${item.quantity} 件）`)
                continue
              }
            }
          }
        } catch (error) {
          console.error('[Checkout] 库存检查异常:', error)
          validationErrors.push('库存检查失败，请稍后重试')
        }
      }
      
      // 基础数据验证
      for (const item of items) {
        // 验证sku_type（必须合法）
        if (!item.sku_type || typeof item.sku_type !== 'string' || item.sku_type.trim() === '') {
          validationErrors.push(`SKU类型无效: ${item.sku_type}`)
        }
        // 验证sku_id（必须非空）
        if (item.sku_id === null || item.sku_id === undefined || item.sku_id === '') {
          validationErrors.push(`SKU ID无效或为空`)
        }
        // 验证price_each（必须 > 0）
        if (!item.price_each || item.price_each <= 0 || !Number.isFinite(item.price_each)) {
          validationErrors.push(`SKU ${item.sku_type}:${item.sku_id} 的价格无效: ${item.price_each}`)
        }
        // 验证数量（必须 >= 1）
        if (!item.quantity || item.quantity < 1 || !Number.isInteger(item.quantity)) {
          validationErrors.push(`SKU ${item.sku_type}:${item.sku_id} 的数量无效: ${item.quantity}`)
        }
        // 验证display.name（必须非空）
        if (!item.display || !item.display.name || typeof item.display.name !== 'string' || item.display.name.trim() === '') {
          validationErrors.push(`SKU ${item.sku_type}:${item.sku_id} 的display.name无效或为空`)
        }
      }

      if (validationErrors.length > 0) {
        console.error('[Checkout] 交易级校验失败:', validationErrors)
        return {
          success: false,
          error: `商品数据不完整，请返回购物车重新加入。错误: ${validationErrors.join('; ')}`
        }
      }

      // 4. 准备订单项数据（统一SKU抽象）
      // 只处理product和super_deal类型（build和custom_build暂不支持）
      // 使用display快照，不再查询产品价格和信息
      const apiItems = items
        .filter(item => item.sku_type === 'product' || item.sku_type === 'super_deal') // 只处理商品和超级特惠
        .map(item => ({
          product_id: String(item.sku_id), // API 要求 product_id 为 string（即使是super_deal也用sku_id）
          quantity: item.quantity,
          price_each: item.price_each,  // 使用价格快照
          display_snapshot: item.display  // 添加display快照（必须存在且display.name非空）
        }))
        .filter((item): item is { product_id: string; quantity: number; price_each: number; display_snapshot: any } => 
          Boolean(
            item !== null &&
            item.display_snapshot &&
            item.display_snapshot.name &&
            typeof item.display_snapshot.name === 'string' &&
            item.display_snapshot.name.trim() !== ''
          )
        )

      // 如果过滤后没有商品（说明只有 build 或 customBuild），提示用户
      if (apiItems.length === 0 && items.length > 0) {
        return {
          success: false,
          error: '当前订单包含整机配置，暂不支持在线下单，请使用普通商品或超级特惠商品'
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

                {/* 商品列表（完全使用CartItem的display快照） */}
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {checkoutItems.map(({ cartItem, partType }, index) => {
                    // 使用price_each计算小计
                    const subtotal = cartItem.price_each * cartItem.quantity
                    const display = cartItem.display
                    const key = `${cartItem.sku_type}-${cartItem.sku_id}-${index}`
                    
                    return (
                      <div key={key} className="flex items-center gap-3 text-sm">
                        <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                          {display.image_url ? (
                            <div
                              className="w-full h-full bg-cover bg-center"
                              style={{ backgroundImage: `url(${display.image_url})` }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">无图</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          {partType && (
                            <p className="text-xs text-gray-500 mb-0.5">{getPartTypeName(partType)}</p>
                          )}
                          {display.source_label && (
                            <p className="text-xs text-orange-600 mb-0.5 font-semibold">{display.source_label}</p>
                          )}
                          <p className="font-medium text-gray-900 truncate">
                            {display.name || `商品 ID: ${cartItem.sku_id}`}
                          </p>
                          {display.specs && typeof display.specs === 'object' && Object.keys(display.specs).length > 0 && (
                            <p className="text-xs text-gray-500 truncate">
                              {typeof display.specs.parts === 'string' 
                                ? display.specs.parts 
                                : Object.entries(display.specs).slice(0, 1).map(([key, value]) => `${value}`).join(', ')}
                            </p>
                          )}
                          <p className="text-gray-600">x{cartItem.quantity}</p>
                        </div>
                        <p className="font-semibold text-gray-900">
                          {formatPriceUSD(subtotal)}
                        </p>
                      </div>
                    )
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
                <ActionButton
                  type="submit"
                  disabled={!isFormValid || isSubmitting}
                  loading={isSubmitting}
                  className="w-full mt-6 px-6 py-3"
                  variant={isFormValid && !isSubmitting ? 'primary' : 'secondary'}
                >
                  {isSubmitting ? '正在提交订单...' : '提交订单'}
                </ActionButton>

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

