'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { useToast } from '@/components/Toast/ToastContext'

// 商品类型（用于下拉选择）
interface Product {
  id: string
  name: string
  price_current: number | null
  price_original: number | null
  image_url?: string | null
}

// 今日特价类型（使用新的 daily_deals 表结构）
interface DailyDeal {
  id: string
  product_id: string
  original_price: number
  deal_price: number
  discount_percent: number
  saved_amount: number
  sort_order: number
  is_active: boolean
  start_at: string
  end_at: string | null
  created_at: string
  updated_at: string
  product?: Product
}

export default function DailyDealsPage() {
  const [deals, setDeals] = useState<DailyDeal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set())
  const { showToast } = useToast()

  // 表单数据（包含价格字段）
  const [formData, setFormData] = useState({
    product_id: '',
    original_price: '',
    deal_price: '',
    sort_order: 0,
    is_active: true,
    start_at: new Date().toISOString().slice(0, 16), // datetime-local 格式
    end_at: '', // 可选，空字符串表示不设置结束时间
  })

  // 计算折扣和节省金额
  const calculateDiscount = () => {
    const original = parseFloat(formData.original_price) || 0
    const deal = parseFloat(formData.deal_price) || 0
    if (original <= 0 || deal <= 0 || deal >= original) {
      return { discountPercent: 0, savedAmount: 0 }
    }
    const discountPercent = ((original - deal) / original) * 100
    const savedAmount = original - deal
    return {
      discountPercent: Math.round(discountPercent * 100) / 100,
      savedAmount: Math.round(savedAmount * 100) / 100
    }
  }

  const { discountPercent, savedAmount } = calculateDiscount()

  // 加载商品列表（用于下拉选择）
  const loadProducts = async () => {
    try {
      setProductsLoading(true)
      
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        console.error('未登录，无法获取商品列表')
        setProducts([])
        return
      }

      const response = await fetch('/api/admin/products/list', {
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok || result.error) {
        console.error('获取商品列表失败:', result.error || '未知错误')
        setProducts([])
        return
      }

      if (!result.data || !Array.isArray(result.data)) {
        console.warn('返回数据格式错误:', result)
        setProducts([])
        return
      }

      // 获取已绑定特价的商品ID
      const existingProductIds = new Set(deals.map(d => d.product_id))
      
      // 过滤掉已绑定的商品
      const availableProducts = result.data
        .filter((product: any) => !existingProductIds.has(product.id))
        .map((product: any) => ({
          id: product.id,
          name: product.name,
          price_current: product.price_current,
          price_original: product.price_original,
          image_url: product.image_url,
        }))
        .sort((a: any, b: any) => (a.name || '').localeCompare(b.name || ''))

      setProducts(availableProducts)
    } catch (err) {
      console.error('加载商品列表异常:', err)
      setProducts([])
    } finally {
      setProductsLoading(false)
    }
  }

  // 加载今日特价列表
  const loadDeals = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('请先登录')
        return
      }

      const response = await fetch('/api/admin/daily-deals/list', {
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '加载失败')
      }

      console.log('[DailyDealsAdmin] loaded', (result.data || []).length, 'deals')
      setDeals(result.data || [])
    } catch (err: any) {
      console.error('加载今日特价失败:', err)
      setError(err.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDeals()
  }, [])

  useEffect(() => {
    if (showModal) {
      loadProducts()
    }
  }, [showModal, deals])

  // 打开新增模态框
  const handleAdd = () => {
    const maxOrder = deals.length > 0 
      ? Math.max(...deals.map(d => d.sort_order)) 
      : 0
    setFormData({
      product_id: '',
      original_price: '',
      deal_price: '',
      sort_order: maxOrder + 1,
      is_active: true,
      start_at: new Date().toISOString().slice(0, 16),
      end_at: '',
    })
    setShowModal(true)
    loadProducts()
  }

  // 关闭模态框
  const handleCloseModal = () => {
    setShowModal(false)
    setFormData({
      product_id: '',
      original_price: '',
      deal_price: '',
      sort_order: 0,
      is_active: true,
      start_at: new Date().toISOString().slice(0, 16),
      end_at: '',
    })
  }

  // 提交表单（新增）
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // 验证价格
      const originalPrice = parseFloat(formData.original_price)
      const dealPrice = parseFloat(formData.deal_price)

      if (!originalPrice || originalPrice <= 0) {
        throw new Error('原价必须大于0')
      }

      if (!dealPrice || dealPrice <= 0) {
        throw new Error('特价必须大于0')
      }

      if (dealPrice >= originalPrice) {
        throw new Error('特价必须小于原价')
      }

      // 转换时间格式：datetime-local -> ISO string
      const startAt = new Date(formData.start_at).toISOString()
      const endAt = formData.end_at ? new Date(formData.end_at).toISOString() : null

      const payload = {
        product_id: formData.product_id,
        original_price: originalPrice,
        deal_price: dealPrice,
        sort_order: formData.sort_order,
        is_active: formData.is_active,
        start_at: startAt,
        end_at: endAt,
      }

      console.log('[DailyDealsAdmin] create payload:', payload)

      const response = await fetch('/api/admin/daily-deals/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '创建失败')
      }

      showToast('创建成功', 'success')
      handleCloseModal()
      loadDeals()
    } catch (err: any) {
      console.error('提交失败:', err)
      showToast(err.message || '操作失败', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // 删除特价
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个特价吗？')) {
      return
    }

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/daily-deals/delete/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '删除失败')
      }

      showToast('删除成功', 'success')
      loadDeals()
    } catch (err: any) {
      console.error('删除失败:', err)
      showToast(err.message || '删除失败', 'error')
    }
  }

  // 快速切换启用/停用状态
  const handleToggleStatus = async (deal: DailyDeal) => {
    try {
      setUpdatingItems(prev => new Set(prev).add(deal.id))

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/daily-deals/update/${deal.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          product_id: deal.product_id,
          original_price: deal.original_price,
          deal_price: deal.deal_price,
          sort_order: deal.sort_order,
          is_active: !deal.is_active,
          start_at: deal.start_at,
          end_at: deal.end_at,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新状态失败')
      }

      setDeals(prev => prev.map(item => 
        item.id === deal.id 
          ? { ...item, is_active: !item.is_active }
          : item
      ))
    } catch (err: any) {
      console.error('更新状态失败:', err)
      showToast(err.message || '更新状态失败', 'error')
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev)
        next.delete(deal.id)
        return next
      })
    }
  }

  // 快速更新排序
  const handleUpdateSort = async (deal: DailyDeal, newSort: number) => {
    try {
      setUpdatingItems(prev => new Set(prev).add(deal.id))

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/daily-deals/update/${deal.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          product_id: deal.product_id,
          original_price: deal.original_price,
          deal_price: deal.deal_price,
          sort_order: newSort,
          is_active: deal.is_active,
          start_at: deal.start_at,
          end_at: deal.end_at,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新排序失败')
      }

      setDeals(prev => prev.map(item => 
        item.id === deal.id 
          ? { ...item, sort_order: newSort }
          : item
      ).sort((a, b) => a.sort_order - b.sort_order))
    } catch (err: any) {
      console.error('更新排序失败:', err)
      showToast(err.message || '更新排序失败', 'error')
      loadDeals()
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev)
        next.delete(deal.id)
        return next
      })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-secondary">加载中...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        {/* 头部 */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="section-title text-3xl font-bold">今日特价管理</h1>
            <p className="section-subtitle mt-1">管理首页今日特价模块</p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 transition-colors"
            >
              返回
            </Link>
            <button
              onClick={handleAdd}
              className="px-4 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors"
            >
              ➕ 新增特价
            </button>
          </div>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* 列表 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="surface-variant">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  排序
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  商品
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  价格
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  开始时间
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  结束时间
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  状态
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="surface-elevated divide-y divide-gray-200">
              {deals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-muted">
                    还没有特价商品，请先添加
                  </td>
                </tr>
              ) : (
                deals.map((deal) => {
                  const product = deal.product
                  const isUpdating = updatingItems.has(deal.id)
                  const sortOrder = deal.sort_order

                  // 格式化时间显示
                  const formatDateTime = (dateStr: string | null) => {
                    if (!dateStr) return '--'
                    try {
                      const date = new Date(dateStr)
                      return date.toLocaleString('zh-CN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    } catch {
                      return dateStr
                    }
                  }

                  return (
                    <tr key={deal.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={sortOrder}
                            onChange={(e) => {
                              const newSort = parseInt(e.target.value) || 0
                              handleUpdateSort(deal, newSort)
                            }}
                            disabled={isUpdating}
                            className="form-input w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                          <span className="text-sm text-muted">（越小越靠前）</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          {product?.image_url && (
                            <img
                              src={product.image_url}
                              alt={product.name || ''}
                              className="w-16 h-16 object-cover rounded border border-gray-200"
                            />
                          )}
                          <div>
                            <div className="text-sm font-medium text-primary">
                              {product?.name || `商品ID: ${deal.product_id}`}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex flex-col gap-1">
                          <div className="text-primary font-semibold">
                            ${deal.deal_price.toFixed(2)}
                          </div>
                          <div className="text-muted line-through text-xs">
                            ${deal.original_price.toFixed(2)}
                          </div>
                          <div className="text-xs text-green-600">
                            节省 ${deal.saved_amount.toFixed(2)} ({deal.discount_percent.toFixed(1)}%)
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-muted">
                        {formatDateTime(deal.start_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-muted">
                        {deal.end_at ? formatDateTime(deal.end_at) : '长期有效'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(deal)}
                          disabled={isUpdating}
                          className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                            deal.is_active
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          } ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {isUpdating ? '更新中...' : (deal.is_active ? '启用' : '停用')}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleDelete(deal.id)}
                          disabled={isUpdating}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          删除
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 模态框 - 新增表单 */}
      {showModal && (
        <div className="fixed inset-0 overlay-dark flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'var(--overlay-dark)' }}>
          <div className="modal-content surface-elevated rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* 模态框头部 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-primary">新增特价</h2>
              <button
                onClick={handleCloseModal}
                className="text-muted hover:text-primary text-2xl transition-colors"
              >
                ×
              </button>
            </div>

            {/* 模态框内容 */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* 选择商品 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  商品 <span className="text-red-500">*</span>
                </label>
                {productsLoading ? (
                  <div className="w-full px-3 py-2 surface-variant text-muted border border-gray-300 rounded-lg">
                    加载商品中...
                  </div>
                ) : (
                  <select
                    value={formData.product_id}
                    onChange={(e) => {
                      const selectedId = e.target.value
                      const selectedProduct = products.find(p => p.id === selectedId)
                      setFormData({ 
                        ...formData, 
                        product_id: selectedId,
                        // 自动填充原价（可编辑）
                        original_price: selectedProduct?.price_original?.toString() || '',
                      })
                    }}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">请选择商品</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} (原价: ${product.price_original || 0})
                      </option>
                    ))}
                  </select>
                )}
                {products.length === 0 && !productsLoading && (
                  <p className="mt-1 text-sm text-muted">
                    所有商品已添加到特价列表中
                  </p>
                )}
              </div>

              {/* 原价 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  原价（快照） <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.original_price}
                  onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="mt-1 text-sm text-muted">商品的原价快照（可编辑）</p>
              </div>

              {/* 特价 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  今日特价 <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.deal_price}
                  onChange={(e) => setFormData({ ...formData, deal_price: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="mt-1 text-sm text-muted">特价必须小于原价</p>
              </div>

              {/* 自动计算的折扣信息 */}
              {formData.original_price && formData.deal_price && 
               parseFloat(formData.original_price) > 0 && 
               parseFloat(formData.deal_price) > 0 && 
               parseFloat(formData.deal_price) < parseFloat(formData.original_price) && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="text-sm font-medium text-blue-900 mb-2">折扣信息（自动计算）</div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted">折扣百分比：</span>
                      <span className="ml-2 font-semibold text-blue-700">{discountPercent.toFixed(2)}%</span>
                    </div>
                    <div>
                      <span className="text-muted">节省金额：</span>
                      <span className="ml-2 font-semibold text-green-700">${savedAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 排序索引 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  排序索引
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.sort_order}
                  onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-sm text-muted">数字越小越靠前</p>
              </div>

              {/* 开始时间 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  开始时间 <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={formData.start_at}
                  onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="mt-1 text-sm text-muted">特价开始生效的时间</p>
              </div>

              {/* 结束时间 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  结束时间
                </label>
                <input
                  type="datetime-local"
                  value={formData.end_at}
                  onChange={(e) => setFormData({ ...formData, end_at: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-sm text-muted">特价结束时间（留空表示长期有效）</p>
              </div>

              {/* 是否启用 */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-primary">启用</span>
                </label>
                <p className="mt-1 text-sm text-muted ml-6">启用后，特价商品会在首页显示</p>
              </div>

              {/* 操作按钮 */}
              <div className="flex gap-4 pt-4 border-t border-gray-200">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 px-6 py-2 rounded-lg font-semibold transition-colors ${
                    submitting
                      ? 'bg-gray-300 text-muted cursor-not-allowed'
                      : 'bg-blue-600 text-on-dark hover:bg-blue-700'
                  }`}
                >
                  {submitting ? '提交中...' : '创建'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={submitting}
                  className="flex-1 px-6 py-2 bg-gray-200 text-primary rounded-lg hover:bg-gray-300 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  取消
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

