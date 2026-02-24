'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { useToast } from '@/components/Toast/ToastContext'
import { getDerivedStatus, getDerivedStatusText, getDerivedStatusColor, type DerivedStatus } from '@/utils/productAvailability'

// 超级特惠商品类型
// MVP 稳定性修复：状态只允许 ON_SALE（上架）和 OFF_SALE（下架）
interface SuperDealProduct {
  id: string
  title: string
  deal_type: 'used' | 'like_new' | 'new_deal'
  description: string | null
  cover_image: string | null
  images: string[] | null
  original_price: number
  deal_price: number | null
  discount_percent: number | null
  currency: string
  stock: number
  condition_note: string | null
  order_index: number
  status: 'ON_SALE' | 'OFF_SALE'  // 只允许上架/下架两种状态
  scheduled_at?: string | null  // 保留字段兼容性，但不再使用
  is_active?: boolean  // 兼容字段（已废弃）
  derived_status?: DerivedStatus  // 派生状态（统一状态模型）
  created_at: string
  updated_at: string
}

// 特惠类型显示名称映射
const dealTypeLabels: Record<string, string> = {
  used: '二手',
  like_new: '基本全新',
  new_deal: '全新特惠',
}

export default function SuperDealsPage() {
  const [deals, setDeals] = useState<SuperDealProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingDeal, setEditingDeal] = useState<SuperDealProduct | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set())
  const [uploading, setUploading] = useState(false)
  const [activeTab, setActiveTab] = useState<'all' | 'used' | 'like_new' | 'new_deal'>('all')
  const [editingStatusItems, setEditingStatusItems] = useState<Set<string>>(new Set())  // 正在编辑状态的商品ID
  const [scheduledAtValues, setScheduledAtValues] = useState<Record<string, string>>({})  // 每个商品的scheduled_at值
  const { showToast } = useToast()

  // 表单数据
  // MVP 稳定性修复：状态只允许 ON_SALE 和 OFF_SALE
  const [formData, setFormData] = useState({
    title: '',
    deal_type: 'used' as 'used' | 'like_new' | 'new_deal',
    description: '',
    cover_image: '',
    images: [] as string[],
    original_price: '',
    deal_price: '',
    discount_percent: '',
    currency: 'USD',
    stock: 0,
    condition_note: '',
    order_index: 0,
    status: 'ON_SALE' as 'ON_SALE' | 'OFF_SALE',  // 只允许上架/下架
  })

  // 加载超级特惠商品列表
  const loadDeals = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('请先登录')
        return
      }

      const response = await fetch('/api/admin/deals', {
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '加载失败')
      }

      console.log('[SuperDealsAdmin] loaded', (result.data || []).length, 'deals')
      setDeals(result.data || [])
    } catch (err: any) {
      console.error('加载超级特惠商品失败:', err)
      setError(err.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDeals()
  }, [])

  // 上传图片
  const handleImageUpload = async (file: File, isCover: boolean = true) => {
    try {
      setUploading(true)

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const formDataUpload = new FormData()
      formDataUpload.append('file', file)
      formDataUpload.append('bucket', 'product-images') // 复用 product-images bucket

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: formDataUpload,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '上传失败')
      }

      if (isCover) {
        setFormData(prev => ({ ...prev, cover_image: result.data.url }))
      } else {
        setFormData(prev => ({ ...prev, images: [...prev.images, result.data.url] }))
      }

      showToast('图片上传成功', 'success')
    } catch (err: any) {
      console.error('上传图片失败:', err)
      showToast(err.message || '上传失败', 'error')
    } finally {
      setUploading(false)
    }
  }

  // 打开新增模态框
  const handleAdd = () => {
    const maxOrder = deals.length > 0 
      ? Math.max(...deals.map(d => d.order_index)) 
      : 0
    setFormData({
      title: '',
      deal_type: 'used',
      description: '',
      cover_image: '',
      images: [],
      original_price: '',
      deal_price: '',
      discount_percent: '',
      currency: 'USD',
      stock: 0,
      condition_note: '',
      order_index: maxOrder + 1,
      status: 'ON_SALE',  // 默认上架
    })
    setEditingDeal(null)
    setShowModal(true)
  }

  // 打开编辑模态框
  // MVP 稳定性修复：旧状态（SOLD_OUT、SCHEDULED）统一转换为 OFF_SALE
  const handleEdit = (deal: SuperDealProduct) => {
    const rawStatus = deal.status
    let normalizedStatus: 'ON_SALE' | 'OFF_SALE' = 'OFF_SALE'
    if (rawStatus === 'ON_SALE' && (deal.stock ?? 0) > 0) {
      normalizedStatus = 'ON_SALE'
    }
    
    setFormData({
      title: deal.title,
      deal_type: deal.deal_type,
      description: deal.description || '',
      cover_image: deal.cover_image || '',
      images: deal.images || [],
      original_price: deal.original_price.toString(),
      deal_price: deal.deal_price?.toString() || '',
      discount_percent: deal.discount_percent?.toString() || '',
      currency: deal.currency || 'USD',
      stock: deal.stock || 0,
      condition_note: deal.condition_note || '',
      order_index: deal.order_index,
      status: normalizedStatus,  // 只允许 ON_SALE 或 OFF_SALE
    })
    setEditingDeal(deal)
    setShowModal(true)
  }

  // 关闭模态框
  const handleCloseModal = () => {
    setShowModal(false)
    setEditingDeal(null)
    setFormData({
      title: '',
      deal_type: 'used',
      description: '',
      cover_image: '',
      images: [],
      original_price: '',
      deal_price: '',
      discount_percent: '',
      currency: 'USD',
      stock: 0,
      condition_note: '',
      order_index: 0,
      status: 'ON_SALE',  // 默认上架
    })
  }

  // 提交表单（新增或更新）
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      // 验证必填字段
      if (!formData.title.trim()) {
        throw new Error('商品标题为必填项')
      }

      if (!formData.original_price || Number(formData.original_price) <= 0) {
        throw new Error('原价必须大于0')
      }

      // 验证价格逻辑：deal_price 和 discount_percent 至少有一个
      if (!formData.deal_price && !formData.discount_percent) {
        throw new Error('特惠价和折扣百分比至少填写一个')
      }

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // MVP 稳定性修复：库存 = 0 时不允许上架
      const stockValue = Number(formData.stock) || 0
      if (formData.status === 'ON_SALE' && stockValue <= 0) {
        showToast('库存为 0 时无法上架商品，请先设置库存', 'error')
        return
      }

      const payload: any = {
        title: formData.title.trim(),
        deal_type: formData.deal_type,
        description: formData.description.trim() || null,
        cover_image: formData.cover_image || null,
        images: formData.images,
        original_price: Number(formData.original_price),
        currency: formData.currency,
        stock: stockValue,
        condition_note: formData.condition_note.trim() || null,
        order_index: Number(formData.order_index) || 0,
        status: formData.status,  // 只会是 ON_SALE 或 OFF_SALE
        scheduled_at: null,  // 清空定时上架字段
      }

      // 处理价格字段
      if (formData.deal_price) {
        payload.deal_price = Number(formData.deal_price)
      }
      if (formData.discount_percent) {
        payload.discount_percent = Number(formData.discount_percent)
      }

      const url = editingDeal 
        ? `/api/admin/deals/${editingDeal.id}`
        : '/api/admin/deals'
      const method = editingDeal ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '操作失败')
      }

      showToast(editingDeal ? '更新成功' : '创建成功', 'success')
      handleCloseModal()
      loadDeals()
    } catch (err: any) {
      console.error('提交失败:', err)
      showToast(err.message || '操作失败', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // 删除特惠商品
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个超级特惠商品吗？')) {
      return
    }

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/deals/${id}`, {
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

  // 获取派生状态（P0修复：统一状态模型，唯一计算来源）
  const getDerivedStatusForDeal = (deal: SuperDealProduct): DerivedStatus => {
    // 优先使用API返回的derived_status（如果存在）
    if (deal.derived_status) {
      return deal.derived_status
    }
    // 如果没有，则计算
    return getDerivedStatus({
      status: deal.status || 'OFF_SALE',
      stock: deal.stock || 0,
      scheduled_at: deal.scheduled_at || null
    })
  }

  // 快速切换状态 - MVP 稳定性修复：只支持 ON_SALE 和 OFF_SALE
  const handleStatusChange = async (deal: SuperDealProduct, newStatus: 'ON_SALE' | 'OFF_SALE') => {
    try {
      setUpdatingItems(prev => new Set(prev).add(deal.id))

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // MVP 稳定性修复：库存 = 0 时禁止上架
      if (newStatus === 'ON_SALE' && (deal.stock ?? 0) <= 0) {
        showToast('库存为 0 时无法上架商品，请先在编辑中补充库存', 'error')
        return
      }

      const payload: any = {
        status: newStatus,
        scheduled_at: null,  // 清空定时上架字段
      }

      const response = await fetch(`/api/admin/deals/${deal.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新状态失败')
      }

      // 强制检查：必须返回真实更新后的数据
      if (!result.data || !result.data.status) {
        throw new Error('状态更新失败，未获取到更新后的数据')
      }

      // 状态更新成功后，重新加载列表以确保数据同步
      showToast('状态更新成功', 'success')
      loadDeals()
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
  const handleUpdateSort = async (deal: SuperDealProduct, newSort: number) => {
    try {
      setUpdatingItems(prev => new Set(prev).add(deal.id))

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/deals/${deal.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          order_index: newSort,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新排序失败')
      }

      setDeals(prev => prev.map(item => 
        item.id === deal.id 
          ? { ...item, order_index: newSort }
          : item
      ).sort((a, b) => a.order_index - b.order_index))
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

  // 按分类过滤
  const filteredDeals = activeTab === 'all' 
    ? deals 
    : deals.filter(d => d.deal_type === activeTab)

  // 统计各分类数量
  const counts = {
    all: deals.length,
    used: deals.filter(d => d.deal_type === 'used').length,
    like_new: deals.filter(d => d.deal_type === 'like_new').length,
    new_deal: deals.filter(d => d.deal_type === 'new_deal').length,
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
            <h1 className="section-title text-3xl font-bold">超级特惠管理</h1>
            <p className="section-subtitle mt-1">管理超级特惠独立商品库（与 products 完全解耦）</p>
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
              ➕ 新增特惠商品
            </button>
          </div>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Tab 分类 */}
        <div className="mb-6 border-b border-gray-200">
          <div className="flex space-x-1 overflow-x-auto">
            {[
              { id: 'all' as const, label: '全部', count: counts.all },
              { id: 'used' as const, label: '二手', count: counts.used },
              { id: 'like_new' as const, label: '基本全新', count: counts.like_new },
              { id: 'new_deal' as const, label: '全新特惠', count: counts.new_deal },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-semibold text-sm whitespace-nowrap transition-colors border-b-2 ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                {tab.label}
                <span className="ml-2 px-2 py-0.5 text-xs bg-gray-200 rounded-full">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 列表 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="surface-variant">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  排序
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  主图
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  标题
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  分类
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  原价
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  特惠价
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  库存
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
              {filteredDeals.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-4 text-center text-muted">
                    还没有特惠商品，请先添加
                  </td>
                </tr>
              ) : (
                filteredDeals.map((deal) => {
                  const isUpdating = updatingItems.has(deal.id)
                  const finalDealPrice = deal.deal_price || (deal.discount_percent 
                    ? deal.original_price * (1 - deal.discount_percent / 100)
                    : null)

                  return (
                    <tr key={deal.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={deal.order_index}
                            onChange={(e) => {
                              const newSort = parseInt(e.target.value) || 0
                              handleUpdateSort(deal, newSort)
                            }}
                            disabled={isUpdating}
                            className="form-input w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {deal.cover_image ? (
                          <img
                            src={deal.cover_image}
                            alt={deal.title}
                            className="w-16 h-16 object-cover rounded border border-gray-200"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-xs text-muted">
                            无图
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-primary">{deal.title}</div>
                        {deal.description && (
                          <div className="text-xs text-secondary mt-1 line-clamp-1">
                            {deal.description}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {dealTypeLabels[deal.deal_type]}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                        ${deal.original_price.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                        {finalDealPrice ? `$${finalDealPrice.toFixed(2)}` : '-'}
                        {deal.discount_percent && (
                          <span className="ml-2 text-xs text-red-600">
                            ({deal.discount_percent}% OFF)
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                        {deal.stock}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {/* 状态下拉选择器 - MVP 稳定性修复：只支持 ON_SALE 和 OFF_SALE */}
                        {(() => {
                          const derivedStatus = getDerivedStatusForDeal(deal)
                          const isUpdating = updatingItems.has(deal.id)
                          const isStockZero = (deal.stock ?? 0) <= 0

                          return (
                            <div className="flex flex-col gap-2 min-w-[140px]">
                              <select
                                value={isStockZero ? 'OFF_SALE' : (derivedStatus === 'ON_SALE' ? 'ON_SALE' : 'OFF_SALE')}
                                onChange={(e) => {
                                  const newStatus = e.target.value as 'ON_SALE' | 'OFF_SALE'
                                  handleStatusChange(deal, newStatus)
                                }}
                                disabled={isUpdating || isStockZero}
                                className={`px-3 py-1 text-xs font-semibold rounded border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                  isUpdating || isStockZero ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'cursor-pointer'
                                }`}
                              >
                                <option value="ON_SALE" disabled={isStockZero}>上架</option>
                                <option value="OFF_SALE">下架</option>
                              </select>
                              {/* 显示当前状态标签 */}
                              <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getDerivedStatusColor(derivedStatus)}`}>
                                {getDerivedStatusText(derivedStatus)}
                              </span>
                              {isStockZero && (
                                <span className="text-xs text-orange-600">库存为0，已强制下架</span>
                              )}
                            </div>
                          )
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => handleEdit(deal)}
                            disabled={isUpdating}
                            className="text-blue-600 hover:text-blue-900 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            编辑
                          </button>
                          <button
                            onClick={() => handleDelete(deal.id)}
                            disabled={isUpdating}
                            className="text-red-600 hover:text-red-900 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            删除
                          </button>
                        </div>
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
          <div className="modal-content surface-elevated rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* 模态框头部 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-primary">
                {editingDeal ? '编辑特惠商品' : '新增特惠商品'}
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
              {/* 商品标题 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  商品标题 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  placeholder="请输入商品标题"
                />
              </div>

              {/* 特惠类型 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  特惠类型 <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.deal_type}
                  onChange={(e) => setFormData({ ...formData, deal_type: e.target.value as 'used' | 'like_new' | 'new_deal' })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="used">二手</option>
                  <option value="like_new">基本全新</option>
                  <option value="new_deal">全新特惠</option>
                </select>
              </div>

              {/* 商品描述 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  商品描述
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="请输入商品描述"
                />
              </div>

              {/* 主图上传 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  主图
                </label>
                <div className="flex items-center gap-4">
                  {formData.cover_image && (
                    <img
                      src={formData.cover_image}
                      alt="主图预览"
                      className="w-32 h-32 object-cover rounded border border-gray-200"
                    />
                  )}
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleImageUpload(file, true)
                      }}
                      disabled={uploading}
                      className="text-sm"
                    />
                    {uploading && <p className="text-xs text-muted mt-1">上传中...</p>}
                  </div>
                </div>
              </div>

              {/* 多图上传 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  多图
                </label>
                <div className="flex flex-wrap gap-4 mb-2">
                  {formData.images.map((img, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={img}
                        alt={`图片${idx + 1}`}
                        className="w-24 h-24 object-cover rounded border border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx)
                          }))
                        }}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleImageUpload(file, false)
                  }}
                  disabled={uploading}
                  className="text-sm"
                />
              </div>

              {/* 原价 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  原价 <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.original_price}
                  onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  placeholder="0.00"
                />
              </div>

              {/* 特惠价和折扣 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    特惠价
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.deal_price}
                    onChange={(e) => setFormData({ ...formData, deal_price: e.target.value })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0.00"
                  />
                  <p className="mt-1 text-xs text-muted">或填写折扣百分比</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    折扣百分比
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.discount_percent}
                    onChange={(e) => setFormData({ ...formData, discount_percent: e.target.value })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0"
                  />
                  <p className="mt-1 text-xs text-muted">至少填写一个</p>
                </div>
              </div>

              {/* 库存 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  库存
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* 成色说明（used 类型专用） */}
              {formData.deal_type === 'used' && (
                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    成色说明
                  </label>
                  <textarea
                    value={formData.condition_note}
                    onChange={(e) => setFormData({ ...formData, condition_note: e.target.value })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={2}
                    placeholder="例如：9成新，轻微使用痕迹"
                  />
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
                  value={formData.order_index}
                  onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 0 })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-sm text-muted">数字越小越靠前</p>
              </div>

              {/* 商品状态 - MVP 稳定性修复：只有上架/下架两种状态 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  商品状态 <span className="text-red-500">*</span>
                </label>
                {(() => {
                  const stockValue = formData.stock || 0
                  const isStockZero = stockValue <= 0
                  
                  return (
                    <>
                      <select
                        value={isStockZero ? 'OFF_SALE' : formData.status}
                        onChange={(e) => {
                          const newStatus = e.target.value as 'ON_SALE' | 'OFF_SALE'
                          setFormData({ ...formData, status: newStatus })
                        }}
                        disabled={isStockZero}
                        className={`form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          isStockZero ? 'bg-gray-100 cursor-not-allowed' : ''
                        }`}
                        required
                      >
                        <option value="ON_SALE" disabled={isStockZero}>上架</option>
                        <option value="OFF_SALE">下架</option>
                      </select>
                      {isStockZero && (
                        <p className="mt-1 text-sm text-orange-600">库存为 0，商品已自动下架。请先补充库存后再上架。</p>
                      )}
                      {!isStockZero && (
                        <p className="mt-1 text-sm text-muted">上架后，商品会在前台显示；下架后，商品将从前台完全消失</p>
                      )}
                    </>
                  )
                })()}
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
