'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import type { Banner } from '@/types/homeContent'

type BannerFormInput = {
  title: string
  title_en?: string
  subtitle?: string
  subtitle_en?: string
  image_url: string
  link_url?: string
  order_index?: number
  is_active?: boolean
}

export default function BannersPage() {
  const [banners, setBanners] = useState<Banner[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null)
  const [uploading, setUploading] = useState(false)

  // 琛ㄥ崟鏁版嵁
  const [formData, setFormData] = useState<BannerFormInput>({
    title: '',
    title_en: '',
    subtitle: '',
    subtitle_en: '',
    image_url: '',
    link_url: '',
    order_index: 0,
    is_active: true,
  })

  // 鍔犺浇杞挱鍒楄〃
  const loadBanners = async () => {
    try {
      setLoading(true)
      setError(null)

      // 鑾峰彇褰撳墠鐢ㄦ埛鐨?session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('璇峰厛鐧诲綍')
        return
      }

      const response = await fetch('/api/admin/banners', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '鍔犺浇澶辫触')
      }

      setBanners(result.data || [])
    } catch (err: any) {
      console.error('鍔犺浇杞挱澶辫触:', err)
      setError(err.message || '鍔犺浇澶辫触')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBanners()
  }, [])

  // 涓婁紶鍥剧墖
  const handleImageUpload = async (file: File) => {
    try {
      setUploading(true)

      // 鑾峰彇褰撳墠鐢ㄦ埛鐨?session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('璇峰厛鐧诲綍')
      }

      const formData = new FormData()
      formData.append('file', file)
      formData.append('bucket', 'banner-images')

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '涓婁紶澶辫触')
      }

      setFormData(prev => ({ ...prev, image_url: result.data.url }))
    } catch (err: any) {
      console.error('涓婁紶鍥剧墖澶辫触:', err)
      alert(err.message || '涓婁紶澶辫触')
    } finally {
      setUploading(false)
    }
  }

  // 鎻愪氦琛ㄥ崟锛堟柊澧炴垨鏇存柊锛?
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      // 鑾峰彇褰撳墠鐢ㄦ埛鐨?session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('璇峰厛鐧诲綍')
      }

      if (editingBanner) {
        // 鏇存柊
        const response = await fetch(`/api/admin/banners/${editingBanner.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(formData),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || '鏇存柊澶辫触')
        }

        alert('鏇存柊鎴愬姛')
      } else {
        // 鏂板
        const response = await fetch('/api/admin/banners', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(formData),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || '鍒涘缓澶辫触')
        }

        alert('鍒涘缓鎴愬姛')
      }

      // 閲嶇疆琛ㄥ崟骞堕噸鏂板姞杞藉垪琛?
      setFormData({
        title: '',
        title_en: '',
        subtitle: '',
        subtitle_en: '',
        image_url: '',
        link_url: '',
        order_index: 0,
        is_active: true,
      })
      setShowForm(false)
      setEditingBanner(null)
      loadBanners()
    } catch (err: any) {
      console.error('鎻愪氦澶辫触:', err)
      alert(err.message || '鎿嶄綔澶辫触')
    }
  }

  // 鍒犻櫎杞挱
  const handleDelete = async (id: string) => {
    if (!confirm('确认删除该轮播吗？')) {
      return
    }

    try {
      // 鑾峰彇褰撳墠鐢ㄦ埛鐨?session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('璇峰厛鐧诲綍')
      }

      const response = await fetch(`/api/admin/banners/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '鍒犻櫎澶辫触')
      }

      alert('鍒犻櫎鎴愬姛')
      loadBanners()
    } catch (err: any) {
      console.error('鍒犻櫎澶辫触:', err)
      alert(err.message || '鍒犻櫎澶辫触')
    }
  }

  // 寮€濮嬬紪杈?
  const handleEdit = (banner: Banner) => {
    setEditingBanner(banner)
    setFormData({
      title: banner.title,
      title_en: (banner as any).title_en || '',
      subtitle: banner.subtitle || '',
      subtitle_en: (banner as any).subtitle_en || '',
      image_url: banner.image_url,
      link_url: banner.link_url || '',
      order_index: banner.order_index,
      is_active: banner.is_active,
    })
    setShowForm(true)
  }

  // 鍙栨秷缂栬緫
  const handleCancel = () => {
    setShowForm(false)
    setEditingBanner(null)
    setFormData({
      title: '',
      title_en: '',
      subtitle: '',
      subtitle_en: '',
      image_url: '',
      link_url: '',
      order_index: 0,
      is_active: true,
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-secondary">鍔犺浇涓?..</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        {/* 澶撮儴 */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="section-title text-3xl font-bold">杞挱绠＄悊</h1>
            <p className="section-subtitle mt-1">绠＄悊棣栭〉杞挱妯箙</p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 transition-colors"
            >
              杩斿洖
            </Link>
            <button
              onClick={() => {
                setShowForm(true)
                setEditingBanner(null)
                setFormData({
                  title: '',
                  subtitle: '',
                  image_url: '',
                  link_url: '',
                  order_index: banners.length > 0 ? Math.max(...banners.map(b => b.order_index)) + 1 : 0,
                  is_active: true,
                })
              }}
              className="px-4 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors"
            >
              鉃?鏂板杞挱
            </button>
          </div>
        </div>

        {/* 閿欒鎻愮ず */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* 琛ㄥ崟 */}
        {showForm && (
          <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-primary mb-4">
              {editingBanner ? '缂栬緫杞挱' : '鏂板杞挱'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  鏍囬 *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  鑻辨枃鏍囬锛堝彲閫夛紝鐣欑┖鑷姩缈昏瘧锛?                </label>
                <input
                  type="text"
                  value={formData.title_en}
                  onChange={(e) => setFormData({ ...formData, title_en: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  鍓爣棰?
                </label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  鑻辨枃鍓爣棰橈紙鍙€夛級
                </label>
                <input
                  type="text"
                  value={formData.subtitle_en}
                  onChange={(e) => setFormData({ ...formData, subtitle_en: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  鍥剧墖 URL *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className="form-input flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <label className="px-4 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 cursor-pointer">
                    {uploading ? '涓婁紶涓?..' : '涓婁紶鍥剧墖'}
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
                  <img
                    src={formData.image_url}
                    alt="棰勮"
                    className="mt-2 w-32 h-20 object-cover rounded border"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  閾炬帴 URL
                </label>
                <input
                  type="text"
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    鎺掑簭绱㈠紩
                  </label>
                  <input
                    type="number"
                    value={formData.order_index}
                    onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 0 })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    鐘舵€?
                  </label>
                  <select
                    value={formData.is_active ? 'true' : 'false'}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'true' })}
                    className="form-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="true">鍚敤</option>
                    <option value="false">鍋滅敤</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingBanner ? '鏇存柊' : '鍒涘缓'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-2 bg-gray-600 text-on-dark rounded-lg hover:bg-gray-700 transition-colors"
                >
                  鍙栨秷
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 鍒楄〃 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="surface-variant">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  鎺掑簭
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  鍥剧墖
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  鏍囬
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  鐘舵€?
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                  鎿嶄綔
                </th>
              </tr>
            </thead>
            <tbody className="surface-elevated divide-y divide-gray-200">
              {banners.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-muted">
                    鏆傛棤杞挱鏁版嵁
                  </td>
                </tr>
              ) : (
                banners.map((banner) => (
                  <tr key={banner.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-primary">
                      {banner.order_index}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <img
                        src={banner.image_url}
                        alt={banner.title}
                        className="w-20 h-12 object-cover rounded"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-primary">{banner.title}</div>
                      {banner.subtitle && (
                        <div className="text-sm text-secondary">{banner.subtitle}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          banner.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {banner.is_active ? '鍚敤' : '鍋滅敤'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleEdit(banner)}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                      >
                        缂栬緫
                      </button>
                      <button
                        onClick={() => handleDelete(banner.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        鍒犻櫎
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


