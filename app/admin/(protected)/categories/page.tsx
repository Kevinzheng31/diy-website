'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@/types/category'

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [uploading, setUploading] = useState(false)

  // 表单数据
  const [formData, setFormData] = useState<CreateCategoryInput>({
    name: '',
    slug: '',
    image_url: '',
  })

  // 加载分类列表
  const loadCategories = async () => {
    try {
      setLoading(true)
      setError(null)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('请先登录')
        return
      }

      const response = await fetch('/api/categories')
      const result = await response.json()

      if (result.error) {
        throw new Error(result.error.message || '加载失败')
      }

      setCategories(result.data || [])
    } catch (err: any) {
      console.error('加载分类失败:', err)
      setError(err.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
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
      formData.append('bucket', 'category-images') // 使用 category-images bucket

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

      setFormData(prev => ({ ...prev, image_url: result.data.url }))
    } catch (err: any) {
      console.error('上传图片失败:', err)
      alert(err.message || '上传失败')
    } finally {
      setUploading(false)
    }
  }

  // 提交表单（新增或更新）
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // 验证必填字段
      if (!formData.name || !formData.slug) {
        alert('分类名称和 slug 为必填项')
        return
      }

      // 这里需要调用分类管理的 API
      // 由于没有现成的 API，我们先使用 Supabase 客户端直接操作
      // 注意：这需要 RLS 策略允许管理员操作
      if (editingCategory) {
        // 更新分类
        const { error: updateError } = await supabase
          .from('categories')
          .update({
            name: formData.name,
            slug: formData.slug,
            image_url: formData.image_url || null,
            icon_url: formData.icon_url || null,
          })
          .eq('id', editingCategory.id)

        if (updateError) {
          throw new Error(updateError.message || '更新失败')
        }

        alert('更新成功')
      } else {
        // 新增分类
        const { error: insertError } = await supabase
          .from('categories')
          .insert({
            name: formData.name,
            slug: formData.slug,
            image_url: formData.image_url || null,
            icon_url: formData.icon_url || null,
          })

        if (insertError) {
          throw new Error(insertError.message || '创建失败')
        }

        alert('创建成功')
      }

      // 重置表单并重新加载列表
      setFormData({
        name: '',
        slug: '',
        image_url: '',
      })
      setShowForm(false)
      setEditingCategory(null)
      loadCategories()
    } catch (err: any) {
      console.error('提交失败:', err)
      alert(err.message || '操作失败')
    }
  }

  // 删除分类
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个分类吗？删除后该分类下的商品将无法正常显示。')) {
      return
    }

    try {
      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const { error: deleteError } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)

      if (deleteError) {
        throw new Error(deleteError.message || '删除失败')
      }

      alert('删除成功')
      loadCategories()
    } catch (err: any) {
      console.error('删除失败:', err)
      alert(err.message || '删除失败')
    }
  }

  // 开始编辑
  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      slug: category.slug,
      image_url: category.image_url || '',
      icon_url: category.icon_url || '',
    })
    setShowForm(true)
  }

  // 取消编辑
  const handleCancel = () => {
    setShowForm(false)
    setEditingCategory(null)
    setFormData({
      name: '',
      slug: '',
      image_url: '',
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
            <h1 className="section-title text-3xl font-bold">分类管理</h1>
            <p className="section-subtitle mt-1">管理商品分类</p>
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
                setEditingCategory(null)
                setFormData({
                  name: '',
                  slug: '',
                  image_url: '',
                })
              }}
              className="px-4 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors"
            >
              ➕ 新增分类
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
              {editingCategory ? '编辑分类' : '新增分类'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    分类名称 *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    Slug *
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    placeholder="例如: cpu, gpu, memory"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  分类图片
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className="form-input flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="图片 URL 或点击上传"
                  />
                  <label className="px-4 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 cursor-pointer">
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
                {formData.image_url && (
                  <div className="mt-2">
                    <img
                      src={formData.image_url}
                      alt="预览"
                      className="w-32 h-32 object-cover rounded border"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingCategory ? '更新' : '创建'}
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
                  图片
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  名称
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  Slug
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="surface-elevated divide-y divide-gray-200">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-muted">
                    暂无分类数据
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <tr key={category.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {category.image_url ? (
                        <img
                          src={category.image_url}
                          alt={category.name}
                          className="w-16 h-16 object-cover rounded"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-muted">
                          无图片
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-primary">{category.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-secondary">{category.slug}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleEdit(category)}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => handleDelete(category.id)}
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
      </div>
    </div>
  )
}

