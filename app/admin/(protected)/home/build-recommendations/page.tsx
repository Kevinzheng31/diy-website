'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import ImageUpload from '@/components/admin/ImageUpload'
import { FormField, FormInput, FormTextarea } from '@/components/admin/Form'

// 推荐装机数据类型
interface RecommendBuild {
  id: string
  title: string
  description: string | null
  cover_image: string | null
  order_index: number
  is_active: boolean
  spec: Record<string, string> | null
  created_at: string
  updated_at: string
}

interface CreateRecommendBuildInput {
  title: string
  description?: string
  cover_image?: string
  order_index?: number
  is_active?: boolean
  spec?: Record<string, string>
}

// 配置清单字段定义
interface SpecFields {
  cpu: string
  gpu: string
  motherboard: string
  memory: string
  storage: string
  psu: string
  cooler: string
  case: string
  case_fans: string
}

export default function BuildRecommendationsPage() {
  const [builds, setBuilds] = useState<RecommendBuild[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingBuild, setEditingBuild] = useState<RecommendBuild | null>(null)
  const [uploading, setUploading] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  // 表单数据
  const [formData, setFormData] = useState<CreateRecommendBuildInput>({
    title: '',
    description: '',
    cover_image: '',
    order_index: 0,
    is_active: true,
    spec: {},
  })

  // 配置清单表单数据
  const [specData, setSpecData] = useState<SpecFields>({
    cpu: '',
    gpu: '',
    motherboard: '',
    memory: '',
    storage: '',
    psu: '',
    cooler: '',
    case: '',
    case_fans: '',
  })

  // 表单验证错误
  const [formErrors, setFormErrors] = useState<{
    title?: string
    order_index?: string
  }>({})

  // 加载推荐列表
  const loadBuilds = async () => {
    try {
      setLoading(true)
      setError(null)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('请先登录')
        return
      }

      const response = await fetch('/api/admin/recommendations', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '加载失败')
      }

      setBuilds(result.data || [])
    } catch (err: any) {
      console.error('加载推荐失败:', err)
      setError(err.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBuilds()
  }, [])

  // 上传图片
  const handleImageUpload = async (file: File) => {
    try {
      setUploading(true)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const formData = new FormData()
      formData.append('file', file)
      formData.append('bucket', 'build-images') // 使用 build-images bucket

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '上传失败')
      }

      setFormData(prev => ({ ...prev, cover_image: result.data.url }))
    } catch (err: any) {
      console.error('上传图片失败:', err)
      alert(err.message || '上传失败')
    } finally {
      setUploading(false)
    }
  }

  // 验证表单
  const validateForm = (): boolean => {
    const errors: { title?: string; order_index?: string } = {}

    if (!formData.title || formData.title.trim() === '') {
      errors.title = '标题为必填项'
    }

    if (formData.order_index !== undefined && !Number.isInteger(formData.order_index)) {
      errors.order_index = '排序索引必须为整数'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // 组装 spec JSON（只包含非空值）
  const buildSpecJson = (): Record<string, string> => {
    const spec: Record<string, string> = {}
    Object.entries(specData).forEach(([key, value]) => {
      if (value && value.trim() !== '') {
        spec[key] = value.trim()
      }
    })
    return spec
  }

  // 提交表单（新增或更新）
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // 验证表单
    if (!validateForm()) {
      return
    }

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // 组装完整的提交数据（包含 spec）
      const specJson = buildSpecJson()
      
      // 调试日志：检查前端组装的 spec
      console.log('[BUILD SPEC] Frontend - Before submit:', {
        specData: specData,
        specJson: specJson,
        specKeys: Object.keys(specJson),
        specValues: Object.values(specJson),
        specStringified: JSON.stringify(specJson)
      })
      
      const submitData = {
        ...formData,
        spec: specJson,
      }

      // 调试日志：检查完整的提交数据
      console.log('[BUILD SPEC] Frontend - Submit data:', {
        hasSpec: 'spec' in submitData,
        spec: submitData.spec,
        specType: typeof submitData.spec,
        specStringified: JSON.stringify(submitData.spec)
      })

      if (editingBuild) {
        // 更新
        const response = await fetch(`/api/admin/recommendations/${editingBuild.id}`, {
          method: 'PUT',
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
        const response = await fetch('/api/admin/recommendations', {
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

      // 重置表单并重新加载列表
      setFormData({
        title: '',
        description: '',
        cover_image: '',
        order_index: 0,
        is_active: true,
        spec: {},
      })
      setSpecData({
        cpu: '',
        gpu: '',
        motherboard: '',
        memory: '',
        storage: '',
        psu: '',
        cooler: '',
        case: '',
        case_fans: '',
      })
      setFormErrors({})
      setShowForm(false)
      setEditingBuild(null)
      loadBuilds()
    } catch (err: any) {
      console.error('提交失败:', err)
      alert(err.message || '操作失败')
    }
  }

  // 删除推荐（软删除）
  const handleDelete = async (id: string) => {
    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/recommendations/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '删除失败')
      }

      alert('删除成功（已软删除）')
      setDeleteConfirmId(null)
      loadBuilds()
    } catch (err: any) {
      console.error('删除失败:', err)
      alert(err.message || '删除失败')
    }
  }

  // 开始编辑
  const handleEdit = (build: RecommendBuild) => {
    setEditingBuild(build)
    setFormData({
      title: build.title,
      description: build.description || '',
      cover_image: build.cover_image || '',
      order_index: build.order_index,
      is_active: build.is_active,
      spec: build.spec || {},
    })
    // 解析 spec JSON 到表单
    const spec = build.spec || {}
    setSpecData({
      cpu: spec.cpu || '',
      gpu: spec.gpu || '',
      motherboard: spec.motherboard || '',
      memory: spec.memory || '',
      storage: spec.storage || '',
      psu: spec.psu || '',
      cooler: spec.cooler || '',
      case: spec.case || '',
      case_fans: spec.case_fans || '',
    })
    setFormErrors({})
    setShowForm(true)
  }

  // 取消编辑
  const handleCancel = () => {
    setShowForm(false)
    setEditingBuild(null)
    setFormData({
      title: '',
      description: '',
      cover_image: '',
      order_index: 0,
      is_active: true,
      spec: {},
    })
    setSpecData({
      cpu: '',
      gpu: '',
      motherboard: '',
      memory: '',
      storage: '',
      psu: '',
      cooler: '',
      case: '',
      case_fans: '',
    })
    setFormErrors({})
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
            <h1 className="section-title text-3xl font-bold">装机推荐管理</h1>
            <p className="section-subtitle mt-1">管理首页装机推荐模块</p>
            {/* 未来扩展说明 */}
            <p className="text-xs text-muted mt-2">
              💡 未来扩展：支持绑定多个商品（CPU、显卡、主板等）、一键生成配置页面、统计点击量
            </p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 transition-colors"
            >
              返回
            </Link>
            <button
              onClick={() => {
                setShowForm(true)
                setEditingBuild(null)
                setFormData({
                  title: '',
                  description: '',
                  cover_image: '',
                  order_index: builds.length > 0 ? Math.max(...builds.map(b => b.order_index)) + 1 : 0,
                  is_active: true,
                  spec: {},
                })
                setSpecData({
                  cpu: '',
                  gpu: '',
                  motherboard: '',
                  memory: '',
                  storage: '',
                  psu: '',
                  cooler: '',
                  case: '',
                  case_fans: '',
                })
                setFormErrors({})
              }}
              className="px-4 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors"
            >
              ➕ 新建推荐
            </button>
          </div>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* 表单 */}
        {showForm && (
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-primary mb-4">
              {editingBuild ? '编辑推荐' : '新建推荐'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="标题" required error={formErrors.title}>
                <FormInput
                  type="text"
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({ ...formData, title: e.target.value })
                    if (formErrors.title) {
                      setFormErrors({ ...formErrors, title: undefined })
                    }
                  }}
                  placeholder="例如：入门级办公配置"
                  required
                />
              </FormField>

              <FormField label="描述" helpText="简短说明，可选">
                <FormTextarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder="例如：适合日常办公、学习使用"
                />
              </FormField>

              <FormField label="封面图片" helpText="图片URL或上传图片">
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <FormInput
                      type="text"
                      value={formData.cover_image || ''}
                      onChange={(e) => setFormData({ ...formData, cover_image: e.target.value })}
                      placeholder="图片URL或使用上传功能"
                    />
                    <label className="px-4 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 cursor-pointer whitespace-nowrap">
                      {uploading ? '上传中...' : '上传图片'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) handleImageUpload(file)
                        }}
                        className="hidden"
                        disabled={uploading}
                      />
                    </label>
                  </div>
                  {formData.cover_image && (
                    <img
                      src={formData.cover_image}
                      alt="预览"
                      className="w-32 h-20 object-cover rounded border"
                    />
                  )}
                </div>
              </FormField>

              <div className="grid grid-cols-2 gap-4">
                <FormField label="排序索引" error={formErrors.order_index} helpText="数字越小越靠前">
                  <FormInput
                    type="number"
                    value={formData.order_index}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 0
                      setFormData({ ...formData, order_index: value })
                      if (formErrors.order_index) {
                        setFormErrors({ ...formErrors, order_index: undefined })
                      }
                    }}
                    min={0}
                  />
                </FormField>

                <FormField label="状态">
                  <select
                    value={formData.is_active ? 'true' : 'false'}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'true' })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="true">启用</option>
                    <option value="false">停用</option>
                  </select>
                </FormField>
              </div>

              {/* 配置清单编辑区域 */}
              <div className="border-t border-gray-200 pt-6 mt-6">
                <h3 className="text-lg font-semibold text-primary mb-4">配置清单</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="CPU" helpText="例如：Intel i5-13400F">
                    <FormInput
                      type="text"
                      value={specData.cpu}
                      onChange={(e) => setSpecData({ ...specData, cpu: e.target.value })}
                      placeholder="例如：Intel i5-13400F"
                    />
                  </FormField>

                  <FormField label="显卡" helpText="例如：RTX 4060">
                    <FormInput
                      type="text"
                      value={specData.gpu}
                      onChange={(e) => setSpecData({ ...specData, gpu: e.target.value })}
                      placeholder="例如：RTX 4060"
                    />
                  </FormField>

                  <FormField label="主板" helpText="例如：B760M">
                    <FormInput
                      type="text"
                      value={specData.motherboard}
                      onChange={(e) => setSpecData({ ...specData, motherboard: e.target.value })}
                      placeholder="例如：B760M"
                    />
                  </FormField>

                  <FormField label="内存" helpText="例如：16GB DDR5">
                    <FormInput
                      type="text"
                      value={specData.memory}
                      onChange={(e) => setSpecData({ ...specData, memory: e.target.value })}
                      placeholder="例如：16GB DDR5"
                    />
                  </FormField>

                  <FormField label="存储" helpText="例如：1TB NVMe SSD">
                    <FormInput
                      type="text"
                      value={specData.storage}
                      onChange={(e) => setSpecData({ ...specData, storage: e.target.value })}
                      placeholder="例如：1TB NVMe SSD"
                    />
                  </FormField>

                  <FormField label="电源" helpText="例如：650W GOLD">
                    <FormInput
                      type="text"
                      value={specData.psu}
                      onChange={(e) => setSpecData({ ...specData, psu: e.target.value })}
                      placeholder="例如：650W GOLD"
                    />
                  </FormField>

                  <FormField label="CPU 散热" helpText="例如：240mm 水冷">
                    <FormInput
                      type="text"
                      value={specData.cooler}
                      onChange={(e) => setSpecData({ ...specData, cooler: e.target.value })}
                      placeholder="例如：240mm 水冷"
                    />
                  </FormField>

                  <FormField label="机箱" helpText="例如：静音机箱">
                    <FormInput
                      type="text"
                      value={specData.case}
                      onChange={(e) => setSpecData({ ...specData, case: e.target.value })}
                      placeholder="例如：静音机箱"
                    />
                  </FormField>

                  <FormField label="机箱风扇" helpText="例如：3 个风扇">
                    <FormInput
                      type="text"
                      value={specData.case_fans}
                      onChange={(e) => setSpecData({ ...specData, case_fans: e.target.value })}
                      placeholder="例如：3 个风扇"
                    />
                  </FormField>
                </div>
                <p className="text-xs text-muted mt-2">
                  💡 提示：所有字段均为可选，留空的项目不会显示在详情页
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingBuild ? '更新' : '创建'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 transition-colors"
                >
                  取消
                </button>
              </div>
            </form>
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
                  封面
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  标题
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  描述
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
              {builds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-muted">
                    暂无推荐数据
                  </td>
                </tr>
              ) : (
                builds.map((build) => (
                  <tr key={build.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                      {build.order_index}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {build.cover_image ? (
                        <img
                          src={build.cover_image}
                          alt={build.title}
                          className="w-20 h-12 object-cover rounded"
                        />
                      ) : (
                        <div className="w-20 h-12 bg-gray-200 rounded flex items-center justify-center text-xs text-muted">
                          无图片
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-primary">{build.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-secondary max-w-xs truncate">
                        {build.description || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          build.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {build.is_active ? '启用' : '停用'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleEdit(build)}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(build.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 删除确认 Modal */}
        {deleteConfirmId && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-primary mb-4">确认删除</h3>
              <p className="text-secondary mb-6">
                确定要删除这个推荐吗？删除后将设置为停用状态（软删除），不会物理删除数据。
              </p>
              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="px-4 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirmId)}
                  className="px-4 py-2 bg-red-600 text-on-dark rounded-lg hover:bg-red-700 transition-colors"
                >
                  确认删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
