'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'

type Category = {
  id: string
  name: string
  name_en?: string | null
  slug: string
  image_url?: string | null
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', name_en: '', slug: '', image_url: '' })

  const loadCategories = async () => {
    try {
      setLoading(true)
      setError(null)

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.access_token) {
        throw new Error('请先登录')
      }

      const response = await fetch('/api/admin/categories?active_only=false&flat=true', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const result = await response.json()

      if (!response.ok || !result?.ok) {
        throw new Error(result?.error?.message || '加载失败')
      }

      setCategories(result.data || [])
    } catch (err: any) {
      setError(err?.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session?.access_token) {
      alert('请先登录')
      return
    }

    const payload = {
      id: editingId || undefined,
      name: form.name,
      name_en: form.name_en || null,
      slug: form.slug,
      image_url: form.image_url || null,
    }

    const response = await fetch('/api/admin/categories', {
      method: editingId ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(payload),
    })

    const result = await response.json()
    if (!response.ok || !result?.ok) {
      alert(result?.error?.message || '保存失败')
      return
    }

    setForm({ name: '', name_en: '', slug: '', image_url: '' })
    setEditingId(null)
    setShowForm(false)
    loadCategories()
  }

  const onDelete = async (id: string) => {
    if (!confirm('确认删除该分类？')) return

    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session?.access_token) {
      alert('请先登录')
      return
    }

    const response = await fetch('/api/admin/categories', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ id }),
    })

    const result = await response.json()
    if (!response.ok || !result?.ok) {
      alert(result?.error?.message || '删除失败')
      return
    }

    loadCategories()
  }

  if (loading) {
    return <div className="p-8">Loading...</div>
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="section-title text-3xl font-bold">分类管理</h1>
            <p className="section-subtitle mt-1">支持中文与英文名称（英文可手动覆盖）</p>
          </div>
          <div className="flex gap-4">
            <Link href="/admin" className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700">返回</Link>
            <button
              onClick={() => {
                setShowForm(true)
                setEditingId(null)
                setForm({ name: '', name_en: '', slug: '', image_url: '' })
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              新增分类
            </button>
          </div>
        </div>

        {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-red-600">{error}</div>}

        {showForm && (
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">{editingId ? '编辑分类' : '新增分类'}</h2>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <input
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="中文名称*"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
                <input
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="英文名称（可选，留空自动翻译）"
                  value={form.name_en}
                  onChange={(e) => setForm((prev) => ({ ...prev, name_en: e.target.value }))}
                />
              </div>
              <input
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="Slug*"
                value={form.slug}
                onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }))}
                required
              />
              <input
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="图片 URL"
                value={form.image_url}
                onChange={(e) => setForm((prev) => ({ ...prev, image_url: e.target.value }))}
              />
              <div className="flex gap-3">
                <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700" type="submit">保存</button>
                <button className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700" type="button" onClick={() => setShowForm(false)}>取消</button>
              </div>
            </form>
          </div>
        )}

        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="surface-variant">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">中文名</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">英文名</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Slug</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">操作</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id} className="border-t">
                  <td className="px-6 py-3">{category.name}</td>
                  <td className="px-6 py-3">{category.name_en || '-'}</td>
                  <td className="px-6 py-3 text-sm text-gray-500">{category.slug}</td>
                  <td className="px-6 py-3 space-x-3">
                    <button
                      className="text-blue-600 hover:text-blue-800"
                      onClick={() => {
                        setShowForm(true)
                        setEditingId(category.id)
                        setForm({
                          name: category.name,
                          name_en: category.name_en || '',
                          slug: category.slug,
                          image_url: category.image_url || '',
                        })
                      }}
                    >
                      编辑
                    </button>
                    <button className="text-red-600 hover:text-red-800" onClick={() => onDelete(category.id)}>删除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

