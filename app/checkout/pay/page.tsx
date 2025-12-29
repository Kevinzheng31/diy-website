'use client'

// 强制动态渲染，避免构建时预渲染导致 useSearchParams() 报错
export const dynamic = 'force-dynamic'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/store/authStore'
import { useOrder } from '@/store/orderStore'
import { formatPriceUSD } from '@/utils/price'
import { getTaxRatePercent } from '@/config/tax'
import Link from 'next/link'

interface PaymentFormData {
  paymentMethod: string
  cardholderName: string
  cardNumber: string
  expiryDate: string
  cvv: string
  billingAddress: string
  zipCode: string
}

interface FormErrors {
  paymentMethod?: string
  cardholderName?: string
  cardNumber?: string
  expiryDate?: string
  cvv?: string
  billingAddress?: string
  zipCode?: string
}

// 提取使用 useSearchParams 的子组件
function PayContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { currentUser, isHydrated: isAuthHydrated } = useAuth()
  const { getOrder, mockPay, isHydrated: isOrderHydrated } = useOrder()
  
  const [order, setOrder] = useState<ReturnType<typeof getOrder>>(undefined)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [formData, setFormData] = useState<PaymentFormData>({
    paymentMethod: 'credit',
    cardholderName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    billingAddress: '',
    zipCode: ''
  })
  
  const [errors, setErrors] = useState<FormErrors>({})

  // 获取订单 ID
  const orderId = searchParams.get('orderId')

  // 加载订单数据
  useEffect(() => {
    if (!isAuthHydrated || !isOrderHydrated || !orderId) return

    // 如果未登录，跳转到登录页
    if (!currentUser) {
      router.push(`/login?redirect=${encodeURIComponent(`/checkout/pay?orderId=${orderId}`)}`)
      return
    }

    // 查找订单
    const foundOrder = getOrder(orderId)

    // 如果找不到订单或订单不属于当前用户，跳转到订单列表
    if (!foundOrder || foundOrder.userId !== currentUser.id) {
      router.push('/orders')
      return
    }

    // 如果订单已支付，跳转到支付成功页
    if (foundOrder.status === 'paid') {
      router.push(`/checkout/pay-success?orderId=${orderId}`)
      return
    }

    setOrder(foundOrder)
    setIsLoading(false)
  }, [orderId, currentUser, isAuthHydrated, isOrderHydrated, getOrder, router])

  // 表单验证
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    if (!formData.paymentMethod) {
      newErrors.paymentMethod = '请选择付款方式'
    }

    if (formData.paymentMethod === 'credit' || formData.paymentMethod === 'mock') {
      if (!formData.cardholderName.trim()) {
        newErrors.cardholderName = '请输入持卡人姓名'
      }
      if (!formData.cardNumber.trim()) {
        newErrors.cardNumber = '请输入卡号'
      }
      if (!formData.expiryDate.trim()) {
        newErrors.expiryDate = '请输入有效期'
      } else if (!/^\d{2}\/\d{2}$/.test(formData.expiryDate)) {
        newErrors.expiryDate = '格式：MM/YY'
      }
      if (!formData.cvv.trim()) {
        newErrors.cvv = '请输入 CVV'
      } else if (!/^\d{3,4}$/.test(formData.cvv)) {
        newErrors.cvv = 'CVV 为 3-4 位数字'
      }
      if (!formData.billingAddress.trim()) {
        newErrors.billingAddress = '请输入账单地址'
      }
      if (!formData.zipCode.trim()) {
        newErrors.zipCode = '请输入邮编'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // 处理表单输入
  const handleInputChange = (field: keyof PaymentFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // 清除该字段的错误
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  // 处理卡号输入（格式化）
  const handleCardNumberChange = (value: string) => {
    // 只保留数字
    const numbers = value.replace(/\D/g, '')
    // 每4位添加空格
    const formatted = numbers.match(/.{1,4}/g)?.join(' ') || numbers
    handleInputChange('cardNumber', formatted.substring(0, 19))
  }

  // 处理有效期输入（格式化）
  const handleExpiryDateChange = (value: string) => {
    // 只保留数字
    const numbers = value.replace(/\D/g, '')
    // 格式化为 MM/YY
    let formatted = numbers
    if (numbers.length >= 2) {
      formatted = `${numbers.substring(0, 2)}/${numbers.substring(2, 4)}`
    }
    handleInputChange('expiryDate', formatted.substring(0, 5))
  }

  // 处理支付提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm() || !order) return

    setIsSubmitting(true)

    try {
      // 模拟支付（mockPay）
      await mockPay(order.id)
      
      // 跳转到支付成功页
      router.push(`/checkout/pay-success?orderId=${order.id}`)
    } catch (error) {
      console.error('Payment failed:', error)
      alert('支付失败，请重试')
      setIsSubmitting(false)
    }
  }

  // 加载状态
  if (!isAuthHydrated || !isOrderHydrated || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 如果没有订单，不显示内容（已跳转）
  if (!order) {
    return null
  }

  // 计算金额
  const itemsTotal = order.amounts?.itemsTotal ?? order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )
  const taxAmount = order.amounts?.taxAmount ?? 0
  const shippingFee = order.amounts?.shippingFee ?? 0
  const grandTotal = order.amounts?.grandTotal ?? order.total

  // 检查表单是否有效
  const isFormValid = formData.paymentMethod &&
    (formData.paymentMethod === 'paypal' || (
      formData.cardholderName.trim() !== '' &&
      formData.cardNumber.trim() !== '' &&
      /^\d{2}\/\d{2}$/.test(formData.expiryDate) &&
      /^\d{3,4}$/.test(formData.cvv) &&
      formData.billingAddress.trim() !== '' &&
      formData.zipCode.trim() !== ''
    ))

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">支付订单</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：订单摘要 */}
            <div className="lg:col-span-1">
              <div className="bg-white border border-gray-200 rounded-lg p-6 sticky top-4">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">订单摘要</h2>
                
                <div className="space-y-3 mb-6">
                  <div className="pb-3 border-b border-gray-200">
                    <p className="text-sm text-gray-600 mb-1">订单编号</p>
                    <p className="font-semibold text-gray-900 font-mono text-sm">{order.id}</p>
                  </div>
                  
                  <div className="flex justify-between text-gray-600">
                    <span>商品总价</span>
                    <span>{formatPriceUSD(itemsTotal)}</span>
                  </div>
                  
                  {taxAmount > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>销售税（{getTaxRatePercent()}%）</span>
                      <span>{formatPriceUSD(taxAmount)}</span>
                    </div>
                  )}
                  
                  {shippingFee > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>运费</span>
                      <span>{formatPriceUSD(shippingFee)}</span>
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

                <Link
                  href="/orders"
                  className="block text-center text-blue-600 hover:text-blue-700 transition-colors text-sm"
                >
                  返回订单列表
                </Link>
              </div>
            </div>

            {/* 右侧：支付表单 */}
            <div className="lg:col-span-2">
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">支付信息</h2>

                <div className="space-y-4">
                  {/* 付款方式 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      付款方式 <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.paymentMethod}
                      onChange={(e) => handleInputChange('paymentMethod', e.target.value)}
                      className={`w-full px-4 py-2 border rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.paymentMethod ? 'border-red-500' : 'border-gray-300'
                      }`}
                    >
                      <option value="credit">信用卡</option>
                      <option value="paypal">PayPal</option>
                      <option value="mock">模拟支付</option>
                    </select>
                    {errors.paymentMethod && (
                      <p className="mt-1 text-sm text-red-500">{errors.paymentMethod}</p>
                    )}
                  </div>

                  {/* 信用卡相关字段（当选择信用卡或模拟支付时显示） */}
                  {(formData.paymentMethod === 'credit' || formData.paymentMethod === 'mock') && (
                    <>
                      {/* 持卡人姓名 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          持卡人姓名 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.cardholderName}
                          onChange={(e) => handleInputChange('cardholderName', e.target.value)}
                          className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            errors.cardholderName ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="请输入持卡人姓名"
                        />
                        {errors.cardholderName && (
                          <p className="mt-1 text-sm text-red-500">{errors.cardholderName}</p>
                        )}
                      </div>

                      {/* 卡号 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          卡号 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.cardNumber}
                          onChange={(e) => handleCardNumberChange(e.target.value)}
                          className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            errors.cardNumber ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="1234 5678 9012 3456"
                          maxLength={19}
                        />
                        {errors.cardNumber && (
                          <p className="mt-1 text-sm text-red-500">{errors.cardNumber}</p>
                        )}
                      </div>

                      {/* 有效期和 CVV */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            有效期 <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={formData.expiryDate}
                            onChange={(e) => handleExpiryDateChange(e.target.value)}
                            className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                              errors.expiryDate ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="MM/YY"
                            maxLength={5}
                          />
                          {errors.expiryDate && (
                            <p className="mt-1 text-sm text-red-500">{errors.expiryDate}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            CVV <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={formData.cvv}
                            onChange={(e) => {
                              const numbers = e.target.value.replace(/\D/g, '')
                              handleInputChange('cvv', numbers.substring(0, 4))
                            }}
                            className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                              errors.cvv ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="123"
                            maxLength={4}
                          />
                          {errors.cvv && (
                            <p className="mt-1 text-sm text-red-500">{errors.cvv}</p>
                          )}
                        </div>
                      </div>

                      {/* 账单地址 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          账单地址 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.billingAddress}
                          onChange={(e) => handleInputChange('billingAddress', e.target.value)}
                          className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            errors.billingAddress ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="请输入账单地址"
                        />
                        {errors.billingAddress && (
                          <p className="mt-1 text-sm text-red-500">{errors.billingAddress}</p>
                        )}
                      </div>

                      {/* 邮编 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          邮编 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.zipCode}
                          onChange={(e) => {
                            const numbers = e.target.value.replace(/\D/g, '')
                            handleInputChange('zipCode', numbers)
                          }}
                          className={`w-full px-4 py-2 border rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            errors.zipCode ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="请输入邮编"
                          maxLength={10}
                        />
                        {errors.zipCode && (
                          <p className="mt-1 text-sm text-red-500">{errors.zipCode}</p>
                        )}
                      </div>
                    </>
                  )}

                  {/* PayPal 提示 */}
                  {formData.paymentMethod === 'paypal' && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-800">
                        选择 PayPal 支付将跳转到 PayPal 支付页面
                      </p>
                    </div>
                  )}

                  {/* 模拟支付提示 */}
                  {formData.paymentMethod === 'mock' && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-sm text-yellow-800">
                        ⚠️ 这是模拟支付，不会进行真实扣款
                      </p>
                    </div>
                  )}

                  {/* 提交按钮 */}
                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={!isFormValid || isSubmitting}
                      className={`w-full px-6 py-3 rounded-lg font-semibold transition-colors ${
                        isFormValid && !isSubmitting
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {isSubmitting ? '处理中...' : '确认支付'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

// 主组件，用 Suspense 包裹使用 useSearchParams 的子组件
export default function PayPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <PayContent />
    </Suspense>
  )
}

