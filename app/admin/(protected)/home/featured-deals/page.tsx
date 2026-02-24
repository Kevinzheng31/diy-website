'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import type { FeaturedDeal, CreateFeaturedDealInput, UpdateFeaturedDealInput } from '@/types/homeContent'

// 商品类型（用于下拉选择）
interface Product {
  id: string
  name: string
  price_current: number | null
  price_original: number | null
}

export default function FeaturedDealsPage() {
  const [deals, setDeals] = useState<FeaturedDeal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingDeal, setEditingDeal] = useState<FeaturedDeal | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null) // 正在更新状态的记录ID

  // 表单数据
  const [formData, setFormData] = useState<CreateFeaturedDealInput>({
    product_id: '',
    discount_percent: undefined,
    is_active: true,
    order_index: 0,
    start_time: undefined,
    end_time: undefined,
  })

  // 加载商品列表（用于下拉选择）
  const loadProducts = async () => {
    try {
      setProductsLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select('id, name, price_current, price_original')
        .order('name', { ascending: true })

      if (error) {
        console.error('获取商品列表失败:', error)
        return
      }

      setProducts(data || [])
    } catch (err) {
      console.error('加载商品列表异常:', err)
    } finally {
      setProductsLoading(false)
    }
  }

  // 加载今日特价列表
  const loadDeals = async () => {
    try {
      setLoading(true)
      setError(null)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('请先登录')
        return
      }

      const response = await fetch('/api/admin/featured-deals', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '加载失败')
      }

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
    loadProducts()
  }, [])

  // 打开新增模态框
  const handleAdd = () => {
    setEditingDeal(null)
    setFormData({
      product_id: '',
      discount_percent: undefined,
      is_active: true,
      order_index: deals.length > 0 ? Math.max(...deals.map(d => d.order_index ?? 0)) + 1 : 0,
      start_time: undefined,
      end_time: undefined,
    })
    setShowModal(true)
    loadProducts() // 确保商品列表已加载
  }

  // 打开编辑模态框
  const handleEdit = (deal: FeaturedDeal) => {
    setEditingDeal(deal)
    // 转换时间格式：从 ISO 字符串转换为 datetime-local 格式（YYYY-MM-DDTHH:mm）
    const formatDateTime = (dateString: string | null | undefined): string => {
      if (!dateString) return ''
      const date = new Date(dateString)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${year}-${month}-${day}T${hours}:${minutes}`
    }

    setFormData({
      product_id: deal.product_id,
      discount_percent: deal.discount_percent || undefined,
      is_active: deal.is_active,
      order_index: deal.order_index ?? 0,
      start_time: formatDateTime(deal.start_time),
      end_time: formatDateTime(deal.end_time),
    })
    setShowModal(true)
  }

  // 关闭模态框
  const handleCloseModal = () => {
    setShowModal(false)
    setEditingDeal(null)
    setFormData({
      product_id: '',
      discount_percent: undefined,
      is_active: true,
      order_index: 0,
      start_time: undefined,
      end_time: undefined,
    })
  }

  // 提交表单（新增或更新）
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // 转换时间格式：从 datetime-local 格式转换为 ISO 字符串
      const formatDateTimeForAPI = (dateTimeString: string | undefined): string | undefined => {
        if (!dateTimeString) return undefined
        // datetime-local 格式：YYYY-MM-DDTHH:mm
        // 转换为 ISO 字符串（添加秒和时区）
        return new Date(dateTimeString).toISOString()
      }

      const submitData: CreateFeaturedDealInput = {
        ...formData,
        start_time: formatDateTimeForAPI(formData.start_time),
        end_time: formatDateTimeForAPI(formData.end_time),
      }

      if (editingDeal) {
        // 更新
        const response = await fetch(`/api/admin/featured-deals/${editingDeal.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(submitData),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || '更新失败')
        }

        alert('更新成功')
      } else {
        // 新增
        const response = await fetch('/api/admin/featured-deals', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(submitData),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || '创建失败')
        }

        alert('创建成功')
      }

      // 关闭模态框并重新加载列表
      handleCloseModal()
      loadDeals()
    } catch (err: any) {
      console.error('提交失败:', err)
      alert(err.message || '操作失败')
    } finally {
      setSubmitting(false)
    }
  }

  // 删除今日特价
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个今日特价吗？')) {
      return
    }

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/featured-deals/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '删除失败')
      }

      alert('删除成功')
      loadDeals()
    } catch (err: any) {
      console.error('删除失败:', err)
      alert(err.message || '删除失败')
    }
  }

  // 快速切换启用/停用状态
  const handleToggleStatus = async (deal: FeaturedDeal) => {
    try {
      setUpdatingStatus(deal.id)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/featured-deals/${deal.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          is_active: !deal.is_active,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新状态失败')
      }

      // 重新加载列表
      loadDeals()
    } catch (err: any) {
      console.error('更新状态失败:', err)
      alert(err.message || '更新状态失败')
    } finally {
      setUpdatingStatus(null)
    }
  }

  // 快速更新排序
  const handleUpdateOrder = async (deal: FeaturedDeal, newOrder: number) => {
    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/featured-deals/${deal.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          order_index: newOrder,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新排序失败')
      }

      // 重新加载列表
      loadDeals()
    } catch (err: any) {
      console.error('更新排序失败:', err)
      alert(err.message || '更新排序失败')
    }
  }

  // 计算特价价格（如果有折扣百分比）
  const calculateDealPrice = (originalPrice: number | null, discountPercent: number | null | undefined) => {
    if (!originalPrice || !discountPercent) return null
    return originalPrice * (1 - discountPercent / 100)
  }

  // 格式化日期时间显示
  const formatDateTime = (dateString: string | null | undefined): string => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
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
                  原价
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  折扣
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  时间范围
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
                    暂无今日特价数据
                  </td>
                </tr>
              ) : (
                deals.map((deal) => {
                  const product = deal.product
                  const dealPrice = product?.price_current && deal.discount_percent
                    ? calculateDealPrice(product.price_current, deal.discount_percent)
                    : product?.price_current || null

                  return (
                    <tr key={deal.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={deal.order_index ?? 0}
                            onChange={(e) => {
                              const newOrder = parseInt(e.target.value) || 0
                              handleUpdateOrder(deal, newOrder)
                            }}
                            className="form-input w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm text-muted">（越小越靠前）</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-primary">
                          {product?.name || `商品ID: ${deal.product_id}`}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                        {product?.price_current ? `$${product.price_current.toFixed(2)}` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                        {deal.discount_percent ? (
                          <div>
                            <div className="font-semibold text-red-600">
                              {dealPrice ? `$${dealPrice.toFixed(2)}` : '-'}
                            </div>
                            <div className="text-xs text-muted">
                              {deal.discount_percent}% 折扣
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted">无折扣</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-secondary">
                        <div>
                          {deal.start_time && (
                            <div>开始：{formatDateTime(deal.start_time)}</div>
                          )}
                          {deal.end_time && (
                            <div>结束：{formatDateTime(deal.end_time)}</div>
                          )}
                          {!deal.start_time && !deal.end_time && <span className="text-muted">-</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(deal)}
                          disabled={updatingStatus === deal.id}
                          className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                            deal.is_active
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          } ${updatingStatus === deal.id ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {updatingStatus === deal.id ? '更新中...' : (deal.is_active ? '启用' : '停用')}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleEdit(deal)}
                          className="text-blue-600 hover:text-blue-900 mr-4"
                        >
                          编辑
                        </button>
                        <button
                          onClick={() => handleDelete(deal.id)}
                          className="text-red-600 hover:text-red-900"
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

      {/* 模态框 - 新增/编辑表单 */}
      {showModal && (
        <div className="fixed inset-0 overlay-dark flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'var(--overlay-dark)' }}>
          <div className="modal-content surface-elevated rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* 模态框头部 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-primary">
                {editingDeal ? '编辑今日特价' : '新增今日特价'}
              </h2>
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
                    onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">请选择商品</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} {product.price_current ? `($${product.price_current.toFixed(2)})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* 折扣百分比 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  折扣百分比（%）
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.discount_percent || ''}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    discount_percent: e.target.value ? parseInt(e.target.value) : undefined 
                  })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="例如：20 表示 8 折"
                />
                <p className="mt-1 text-sm text-muted">
                  可选。填写后会自动计算特价价格。例如：20 表示打 8 折（原价的 80%）
                </p>
              </div>

              {/* 开始时间 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  开始时间
                </label>
                <input
                  type="datetime-local"
                  value={formData.start_time || ''}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value || undefined })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-sm text-muted">可选。不设置则立即生效</p>
              </div>

              {/* 结束时间 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  结束时间
                </label>
                <input
                  type="datetime-local"
                  value={formData.end_time || ''}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value || undefined })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-sm text-muted">可选。不设置则永久有效</p>
              </div>

              {/* 排序索引 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  排序索引
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.order_index}
                  onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 0 })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-sm text-muted">数字越小越靠前</p>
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
                  {submitting ? '提交中...' : (editingDeal ? '更新' : '创建')}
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
