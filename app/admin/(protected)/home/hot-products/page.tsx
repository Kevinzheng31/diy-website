'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { useToast } from '@/components/Toast/ToastContext'
import type { HotProduct, CreateHotProductInput } from '@/types/homeContent'

// 商品类型（用于下拉选择）
interface Product {
  id: string
  name: string
  status: string  // P0: 用于显示商品状态
  price_current: number | null
  price_original: number | null
  image_url?: string | null
}

export default function HotProductsPage() {
  const [hotProducts, setHotProducts] = useState<HotProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set()) // 正在更新的记录ID集合
  const { showToast } = useToast()

  // 表单数据
  const [formData, setFormData] = useState<CreateHotProductInput>({
    product_id: '',
    is_active: true,
    order_index: 0,
  })

  // 加载商品列表（用于下拉选择）
  // P0 约束：只显示 status = 'active' 的商品，排除已在热销列表中的商品
  const loadProducts = async () => {
    try {
      setProductsLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select('id, name, status, price_current, price_original, image_url')
        .eq('status', 'active')  // P0: 只加载已上架的商品
        .order('name', { ascending: true })

      if (error) {
        console.error('获取商品列表失败:', error)
        return
      }

      // 获取已在热销列表中的商品ID
      const existingProductIds = new Set(hotProducts.map(hp => hp.product_id))
      
      // 过滤掉已在热销列表中的商品
      const availableProducts = (data || []).filter(
        product => !existingProductIds.has(product.id)
      )

      setProducts(availableProducts)
    } catch (err) {
      console.error('加载商品列表异常:', err)
    } finally {
      setProductsLoading(false)
    }
  }

  // 加载热销产品列表
  const loadHotProducts = async () => {
    try {
      setLoading(true)
      setError(null)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('请先登录')
        return
      }

      const response = await fetch('/api/admin/hot-products/list', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '加载失败')
      }

      setHotProducts(result.data || [])
    } catch (err: any) {
      console.error('加载热销产品失败:', err)
      setError(err.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHotProducts()
  }, [])

  // 当模态框打开时，加载可选商品列表
  useEffect(() => {
    if (showModal) {
      loadProducts()
    }
  }, [showModal])

  // 打开新增模态框
  const handleAdd = () => {
    setFormData({
      product_id: '',
      is_active: true,
      order_index: hotProducts.length > 0 ? Math.max(...hotProducts.map(hp => hp.order_index)) + 1 : 0,
    })
    setShowModal(true)
    loadProducts()
  }

  // 关闭模态框
  const handleCloseModal = () => {
    setShowModal(false)
    setFormData({
      product_id: '',
      is_active: true,
      order_index: 0,
    })
  }

  // 提交表单（新增）
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch('/api/admin/hot-products/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '创建失败')
      }

      showToast('创建成功', 'success')
      handleCloseModal()
      loadHotProducts()
    } catch (err: any) {
      console.error('提交失败:', err)
      showToast(err.message || '操作失败', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // 删除热销产品
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个热销产品吗？')) {
      return
    }

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/hot-products/delete/${id}`, {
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
      loadHotProducts()
    } catch (err: any) {
      console.error('删除失败:', err)
      showToast(err.message || '删除失败', 'error')
    }
  }

  // 快速切换启用/停用状态
  const handleToggleStatus = async (hotProduct: HotProduct) => {
    try {
      setUpdatingItems(prev => new Set(prev).add(hotProduct.id))

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/hot-products/update/${hotProduct.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          is_active: !hotProduct.is_active,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新状态失败')
      }

      // 更新本地状态
      setHotProducts(prev => prev.map(item => 
        item.id === hotProduct.id 
          ? { ...item, is_active: !item.is_active }
          : item
      ))
    } catch (err: any) {
      console.error('更新状态失败:', err)
      showToast(err.message || '更新状态失败', 'error')
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev)
        next.delete(hotProduct.id)
        return next
      })
    }
  }

  // 快速更新排序
  const handleUpdateOrder = async (hotProduct: HotProduct, newOrder: number) => {
    try {
      setUpdatingItems(prev => new Set(prev).add(hotProduct.id))

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/hot-products/update/${hotProduct.id}`, {
        method: 'PUT',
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

      // 更新本地状态
      setHotProducts(prev => prev.map(item => 
        item.id === hotProduct.id 
          ? { ...item, order_index: newOrder }
          : item
      ).sort((a, b) => a.order_index - b.order_index))
    } catch (err: any) {
      console.error('更新排序失败:', err)
      showToast(err.message || '更新排序失败', 'error')
      // 重新加载以恢复正确的状态
      loadHotProducts()
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev)
        next.delete(hotProduct.id)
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
            <h1 className="section-title text-3xl font-bold">热销产品管理</h1>
            <p className="section-subtitle mt-1">管理首页热销产品模块</p>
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
              ➕ 新增热销产品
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
                  状态
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="surface-elevated divide-y divide-gray-200">
              {hotProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-muted">
                    暂无热销产品数据
                  </td>
                </tr>
              ) : (
                hotProducts.map((hotProduct) => {
                  const product = hotProduct.product
                  const isUpdating = updatingItems.has(hotProduct.id)

                  return (
                    <tr key={hotProduct.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={hotProduct.order_index}
                            onChange={(e) => {
                              const newOrder = parseInt(e.target.value) || 0
                              handleUpdateOrder(hotProduct, newOrder)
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
                              {product?.name || `商品ID: ${hotProduct.product_id}`}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                        {product?.price_current ? `$${product.price_current.toFixed(2)}` : '-'}
                        {product?.price_original && product.price_original > (product.price_current || 0) && (
                          <span className="ml-2 text-xs text-muted line-through">
                            ${product.price_original.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(hotProduct)}
                          disabled={isUpdating}
                          className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                            hotProduct.is_active
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          } ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {isUpdating ? '更新中...' : (hotProduct.is_active ? '启用' : '停用')}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleDelete(hotProduct.id)}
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
              <h2 className="text-xl font-semibold text-primary">新增热销产品</h2>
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
                {products.length === 0 && !productsLoading && (
                  <p className="mt-1 text-sm text-muted">
                    没有可选商品。可能原因：所有已上架商品都已添加，或没有已上架的商品。
                  </p>
                )}
                <p className="mt-1 text-xs text-muted">
                  💡 仅显示已上架（status=active）的商品
                </p>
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
                <p className="mt-1 text-sm text-muted ml-6">启用后，热销产品会在首页显示</p>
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

