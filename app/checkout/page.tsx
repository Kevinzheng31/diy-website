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

  // 处理提交订单
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // 验证表单
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    // 确保获取到正确的 userId（如果用户已登录）
    const userId = currentUser?.id || null

    // 准备订单项数据（支持所有类型）
    // 辅助函数：将 string id 转换为 number（用于 createOrder 的类型要求）
    const idToNumber = (id: string | number): number => {
      if (typeof id === 'number') return id
      // 对于 string id，使用简单的 hash 转换为 number
      let hash = 0
      for (let i = 0; i < id.length; i++) {
        const char = id.charCodeAt(i)
        hash = ((hash << 5) - hash) + char
        hash = hash & hash // 转换为 32 位整数
      }
      return Math.abs(hash)
    }

    const orderItems = cartItemsWithProducts.map((item) => {
      if (item.type === 'product') {
        // 使用类型保护函数进行类型缩小
        const price = isNormalizedProduct(item.product)
          ? item.product.currentPrice
          : item.product.price
        return {
          id: idToNumber(item.product.id),
          quantity: item.quantity,
          price
        }
      } else if (item.type === 'build') {
        return {
          id: idToNumber(item.build.id),
          quantity: item.quantity,
          price: item.build.totalPrice
        }
      } else {
        return {
          id: item.customBuild.id, // CustomBuildData.id 已经是 number
          quantity: item.quantity,
          price: item.customBuild.price
        }
      }
    })

    // 创建订单（包含所有金额字段）
    const orderId = createOrder(
      userId,
      orderItems,
      grandTotal,
      {
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        note: formData.note || undefined
      },
      {
        itemsTotal,
        taxAmount,
        shippingFee,
        grandTotal
      }
    )

      // 根据模式处理
      if (isBuildMode) {
        // build 模式：不清空购物车，但标记 orderDraft 为已支付（在支付成功页面处理）
        // 这里不做任何操作，保持 orderDraft 直到支付成功
      } else {
        // 普通模式：清空购物车
        clearCart()
      }

      // 跳转到支付页面
      setTimeout(() => {
        router.push(`/checkout/pay?orderId=${orderId}`)
      }, 100)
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
                  {isSubmitting ? '提交中...' : '提交订单'}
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

