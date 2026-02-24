'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { useToast } from '@/components/Toast/ToastContext'
import type { NewProduct, CreateNewProductInput } from '@/types/homeContent'

// 商品类型（用于下拉选择）
interface Product {
  id: string
  name: string
  status: string  // P0: 用于过滤只显示已上架商品
  price_current: number | null
  price_original: number | null
  image_url?: string | null
}

export default function NewProductsPage() {
  const [newProducts, setNewProducts] = useState<NewProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set()) // 正在更新的记录ID集合
  const { showToast } = useToast()

  // 表单数据
  const [formData, setFormData] = useState<CreateNewProductInput>({
    product_id: '',
    is_active: true,
    order_index: 0,
  })

  // 加载商品列表（用于下拉选择，排除已在新品列表中的商品）
  const loadProducts = async () => {
    try {
      setProductsLoading(true)
      
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        console.error('未登录，无法获取商品列表')
        setProducts([])
        return
      }

      // 使用管理员 API 路由获取商品列表，使用 Service Role Key 绕过 RLS
      const response = await fetch('/api/admin/products/list', {
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      // 输出调试日志
      console.log('[NewProductsAdmin] products from API:', result)

      if (!response.ok || result.error) {
        console.error('获取商品列表失败:', result.error || '未知错误')
        setProducts([])
        return
      }

      if (!result.data || !Array.isArray(result.data)) {
        console.warn('[loadProducts] 返回数据格式错误:', result)
        setProducts([])
        return
      }

      // P0 约束：只显示已上架（status = 'active'）的商品
      // 获取已在新品列表中的商品ID
      const existingProductIds = new Set(newProducts.map(np => np.product_id))
      
      // 过滤掉已在新品列表中的商品，以及非上架商品
      const selectableProducts = result.data
        .filter((product: any) => 
          !existingProductIds.has(product.id) && 
          product.status === 'active'  // P0: 只显示已上架商品
        )
        .map((product: any) => ({
          id: product.id,
          name: product.name,
          status: product.status,
          price_current: product.price_current,
          price_original: product.price_original,
          image_url: product.image_url,
        }))
        .sort((a: any, b: any) => (a.name || '').localeCompare(b.name || ''))

      setProducts(selectableProducts)
    } catch (err) {
      console.error('加载商品列表异常:', err)
      setProducts([])
    } finally {
      setProductsLoading(false)
    }
  }

  // 加载新品列表
  const loadNewProducts = async () => {
    try {
      setLoading(true)
      setError(null)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('请先登录')
        return
      }

      const response = await fetch('/api/admin/new-products/list', {
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '加载失败')
      }

      setNewProducts(result.data || [])
    } catch (err: any) {
      console.error('加载新品失败:', err)
      setError(err.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNewProducts()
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
      order_index: newProducts.length > 0 ? Math.max(...newProducts.map(np => np.order_index)) + 1 : 0,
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

      // 构建提交 payload，确保 product_id 是 UUID
      const payload = {
        product_id: formData.product_id,
        order_index: formData.order_index,
        is_active: formData.is_active,
      }

      // 调试日志：确认 payload 格式
      console.log('[CreateNewProduct] payload:', payload)
      console.log('[CreateNewProduct] product_id type:', typeof payload.product_id)
      console.log('[CreateNewProduct] product_id value:', payload.product_id)

      const response = await fetch('/api/admin/new-products/create', {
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
      loadNewProducts()
    } catch (err: any) {
      console.error('提交失败:', err)
      showToast(err.message || '操作失败', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // 删除新品
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个新品吗？')) {
      return
    }

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/new-products/delete/${id}`, {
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
      loadNewProducts()
    } catch (err: any) {
      console.error('删除失败:', err)
      showToast(err.message || '删除失败', 'error')
    }
  }

  // 快速切换启用/停用状态
  const handleToggleStatus = async (newProduct: NewProduct) => {
    try {
      setUpdatingItems(prev => new Set(prev).add(newProduct.id))

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/new-products/update/${newProduct.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          is_active: !newProduct.is_active,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新状态失败')
      }

      // 更新本地状态
      setNewProducts(prev => prev.map(item => 
        item.id === newProduct.id 
          ? { ...item, is_active: !item.is_active }
          : item
      ))
    } catch (err: any) {
      console.error('更新状态失败:', err)
      showToast(err.message || '更新状态失败', 'error')
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev)
        next.delete(newProduct.id)
        return next
      })
    }
  }

  // 快速更新排序
  const handleUpdateOrder = async (newProduct: NewProduct, newOrder: number) => {
    try {
      setUpdatingItems(prev => new Set(prev).add(newProduct.id))

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/new-products/update/${newProduct.id}`, {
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
      setNewProducts(prev => prev.map(item => 
        item.id === newProduct.id 
          ? { ...item, order_index: newOrder }
          : item
      ).sort((a, b) => a.order_index - b.order_index))
    } catch (err: any) {
      console.error('更新排序失败:', err)
      showToast(err.message || '更新排序失败', 'error')
      // 重新加载以恢复正确的状态
      loadNewProducts()
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev)
        next.delete(newProduct.id)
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
            <h1 className="section-title text-3xl font-bold">新品上市管理</h1>
            <p className="section-subtitle mt-1">管理首页新品上市模块</p>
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
              ➕ 新增新品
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
              {newProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-muted">
                    还没有新品，请先添加
                  </td>
                </tr>
              ) : (
                newProducts.map((newProduct) => {
                  const product = newProduct.product
                  const isUpdating = updatingItems.has(newProduct.id)

                  return (
                    <tr key={newProduct.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={newProduct.order_index}
                            onChange={(e) => {
                              const newOrder = parseInt(e.target.value) || 0
                              handleUpdateOrder(newProduct, newOrder)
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
                              {product?.name || `商品ID: ${newProduct.product_id}`}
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
                          onClick={() => handleToggleStatus(newProduct)}
                          disabled={isUpdating}
                          className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                            newProduct.is_active
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          } ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {isUpdating ? '更新中...' : (newProduct.is_active ? '启用' : '停用')}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleDelete(newProduct.id)}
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
              <h2 className="text-xl font-semibold text-primary">新增新品</h2>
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
                      console.log('[NewProductsAdmin] selected product_id:', selectedId)
                      setFormData({ ...formData, product_id: selectedId })
                    }}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">请选择商品</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} (${product.price_current || 0})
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
                <p className="mt-1 text-sm text-muted ml-6">启用后，新品会在首页显示</p>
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

