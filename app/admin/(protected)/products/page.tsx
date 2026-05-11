'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getProducts, Product, GetProductsResult, deleteProduct } from '@/lib/supabase/products'
import { supabase } from '@/lib/supabaseClient'
import { getDerivedStatus, getDerivedStatusText, getDerivedStatusColor, type DerivedStatus } from '@/utils/productAvailability'

export default function AdminProductsPage() {
  const router = useRouter()
  const [result, setResult] = useState<GetProductsResult>({
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('') // 输入框的本地状态
  const [searchQuery, setSearchQuery] = useState('') // 实际用于查询的状态
  const [currentPage, setCurrentPage] = useState(1)
  const [deletingId, setDeletingId] = useState<string | null>(null) // 正在删除的商品 ID
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null) // 正在更新状态的商品 ID
  const [categoryMap, setCategoryMap] = useState<Map<string, string>>(new Map()) // 分类映射表

  // 处理返回按钮
  const handleBack = () => {
    console.log('返回管理员主页')
    // 直接跳转到管理员主页，不依赖浏览器历史记录
    router.push('/admin')
  }

  // 加载分类映射表（只在组件挂载时执行一次）
  useEffect(() => {
    async function loadCategories() {
      try {
        const { data: categories, error } = await supabase
          .from('categories')
          .select('id, name')
          .order('name', { ascending: true })

        if (error) {
          console.error('加载分类列表失败:', error)
          return
        }

        // 构建分类映射表：category_id -> category_name
        const map = new Map<string, string>()
        if (categories && Array.isArray(categories)) {
          categories.forEach(cat => {
            if (cat.id && cat.name) {
              map.set(cat.id, cat.name)
            }
          })
        }
        setCategoryMap(map)
        console.log('分类映射表加载成功，共', map.size, '个分类')
      } catch (err: any) {
        console.error('加载分类列表异常:', err)
      }
    }

    loadCategories()
  }, [])

  // 获取分类名称的辅助函数
  function getCategoryName(product: Product): string {
    if (product.category_id && categoryMap.has(product.category_id)) {
      return categoryMap.get(product.category_id)!
    }
    return '未分类'
  }

  // 加载商品列表（只在 currentPage 或 searchQuery 改变时触发）
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true)
        setError(null)
        
        console.log('开始加载商品列表，页码:', currentPage, '搜索关键词:', searchQuery)
        
        const data = await getProducts({
          page: currentPage,
          pageSize: 10,
          search: searchQuery || undefined,
        })
        
        console.log('商品列表加载成功:', {
          total: data.total,
          dataLength: data.data.length,
          page: data.page,
          totalPages: data.totalPages,
          firstItem: data.data[0] || null
        })
        
        setResult(data)
      } catch (err: any) {
        console.error('加载商品列表失败:', err)
        console.error('错误详情:', JSON.stringify(err, null, 2))
        setError(err.message || '加载失败')
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [currentPage, searchQuery])

  // 处理搜索（点击搜索按钮或按 Enter 时触发）
  const handleSearch = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault()
    }
    // 更新实际查询状态，触发 useEffect 执行查询
    setSearchQuery(searchInput.trim())
    // 搜索时重置到第一页
    setCurrentPage(1)
  }

  // 处理输入框 Enter 键
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch()
    }
  }

  // 处理分页
  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const handleNextPage = () => {
    if (currentPage < result.totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  // 处理状态切换（上架/下架）
  // MVP 稳定性修复：库存 = 0 时禁止上架
  // P1-1 修复：状态值统一为 active/draft（P0 规范），错误提示使用 result.error.message
  const handleToggleStatus = async (product: Product) => {
    try {
      setUpdatingStatusId(product.id)
      setError(null)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // 上下线统一使用 is_active：取反当前值
      const currentActive = product.is_active ?? ((product as any).status === 'active' || (product as any).status === 'on_shelf')
      const newActive = !currentActive

      if (newActive && (product.stock ?? 0) <= 0) {
        setError('库存为 0 时无法上架商品，请先在编辑页面补充库存')
        setUpdatingStatusId(null)
        return
      }

      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          is_active: newActive,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        // P1-1 修复：使用 result.error.message 而非 result.error（对象）
        const errorMsg = typeof result.error === 'object' 
          ? result.error?.message || '更新状态失败' 
          : result.error || '更新状态失败'
        throw new Error(errorMsg)
      }

      // 重新加载当前页数据
      const data = await getProducts({
        page: currentPage,
        pageSize: 10,
        search: searchQuery || undefined,
      })
      setResult(data)
    } catch (err: any) {
      console.error('更新状态失败:', err)
      setError(err.message || '更新状态失败，请稍后重试')
    } finally {
      setUpdatingStatusId(null)
    }
  }

  // 获取派生状态（统一使用 is_active + stock）
  const getDerivedStatusForProduct = (product: Product & { derived_status?: DerivedStatus }): DerivedStatus => {
    if (product.derived_status) return product.derived_status
    return getDerivedStatus({
      is_active: product.is_active ?? ((product as any).status === 'active' || (product as any).status === 'on_shelf'),
      stock: product.stock,
      scheduled_at: (product as any).scheduled_at || null
    })
  }

  // 处理删除商品
  const handleDelete = async (productId: string, productName: string) => {
    // 确认删除
    const confirmed = window.confirm(`确认删除商品"${productName}"吗？此操作不可恢复。`)
    if (!confirmed) {
      return
    }

    try {
      setDeletingId(productId)
      setError(null)

      // 调用删除函数
      await deleteProduct(productId)

      console.log('商品删除成功:', productId)

      // 如果当前页只剩下这一条数据，且不是第一页，则跳转到上一页
      if (result.data.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1)
      } else {
        // 重新加载当前页数据
        const data = await getProducts({
          page: currentPage,
          pageSize: 10,
          search: searchQuery || undefined,
        })
        setResult(data)
      }
    } catch (err: any) {
      console.error('删除商品失败:', err)
      setError(err.message || '删除商品失败，请稍后重试')
    } finally {
      setDeletingId(null)
    }
  }

  // 加载状态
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

  // 错误状态
  if (error) {
    return (
      <div className="min-h-screen surface-variant">
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600">加载失败: {error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 px-4 py-2 bg-red-600 text-on-dark rounded-lg hover:bg-red-700 transition-colors"
            >
              重试
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题和返回按钮 */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <button
                onClick={handleBack}
                className="text-secondary hover:text-primary font-medium inline-flex items-center gap-1 transition-colors"
              >
                <span>⬅</span>
                <span>返回</span>
              </button>
              <h1 className="section-title text-3xl font-bold">商品管理</h1>
            </div>
            <Link
              href="/admin/products/new"
              className="px-6 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors font-semibold inline-flex items-center gap-2"
            >
              <span>+</span>
              <span>新增商品</span>
            </Link>
          </div>
          
          {/* 搜索框 */}
          <form onSubmit={handleSearch} className="mb-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="搜索商品名称..."
                className="form-input flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 text-on-dark rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                搜索
              </button>
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('')
                    setSearchQuery('')
                    setCurrentPage(1)
                  }}
                  className="px-6 py-2 bg-gray-200 text-primary rounded-lg hover:bg-gray-300 transition-colors"
                >
                  清除
                </button>
              )}
            </div>
          </form>
        </div>

        {/* 商品表格 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 overflow-hidden">
          {result.data.length === 0 ? (
            <div className="p-8 text-center text-secondary">
              <p>{searchQuery ? '未找到匹配的商品' : '暂无商品数据'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="surface-variant border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      图片
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      名称
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      分类
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                      当前价格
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
                  {result.data.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        {/* 优先使用 main_image_url，否则使用 image_url */}
                        {(product.main_image_url || product.image_url || (Array.isArray((product as any).images)
                          ? (product as any).images.find((img: any) => typeof img?.url === 'string' && img.url.trim() !== '')?.url
                          : '')) ? (
                          <img
                            src={(product.main_image_url || product.image_url || (Array.isArray((product as any).images)
                              ? (product as any).images.find((img: any) => typeof img?.url === 'string' && img.url.trim() !== '')?.url
                              : '')) || '/images/placeholder.png'}
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded"
                            onError={(e) => {
                              // 图片加载失败时显示占位符
                              const target = e.target as HTMLImageElement
                              target.style.display = 'none'
                              if (target.nextSibling) return
                              const placeholder = document.createElement('div')
                              placeholder.className = 'w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-muted text-xs'
                              placeholder.textContent = '无图'
                              target.parentNode?.appendChild(placeholder)
                            }}
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-muted text-xs">
                            无图
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-primary">{product.name}</div>
                        {product.description && (
                          <div className="text-xs text-secondary mt-1 line-clamp-2">
                            {product.description}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-secondary">
                          {getCategoryName(product)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-primary">
                          ${product.price_current?.toFixed(2) || '0.00'}
                        </div>
                        {product.price_original && product.price_original > (product.price_current || 0) && (
                          <div className="text-xs text-muted line-through">
                            ${product.price_original.toFixed(2)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-primary">{product.stock ?? 0}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {/* P0修复：状态列使用derived_status（统一状态模型，唯一计算来源） */}
                        {(() => {
                          const derivedStatus = getDerivedStatusForProduct(product)
                          return (
                            <button
                              onClick={() => handleToggleStatus(product)}
                              disabled={updatingStatusId === product.id}
                              className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${getDerivedStatusColor(derivedStatus)} ${
                                updatingStatusId === product.id ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                              }`}
                            >
                              {updatingStatusId === product.id ? '更新中...' : getDerivedStatusText(derivedStatus, (product as any).scheduled_at)}
                            </button>
                          )
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-4">
                          <Link
                            href={`/admin/products/edit/${product.id}`}
                            className="text-blue-600 hover:text-blue-700 font-semibold text-sm"
                          >
                            编辑
                          </Link>
                          <button
                            onClick={() => handleDelete(product.id, product.name)}
                            disabled={deletingId === product.id}
                            className={`text-red-600 hover:text-red-700 font-semibold text-sm transition-colors ${
                              deletingId === product.id
                                ? 'opacity-50 cursor-not-allowed'
                                : ''
                            }`}
                          >
                            {deletingId === product.id ? '删除中...' : '删除'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 分页控件 */}
        {result.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-secondary">
              显示第 {(currentPage - 1) * result.pageSize + 1} - {Math.min(currentPage * result.pageSize, result.total)} 条，
              共 {result.total} 条
            </div>
            <div className="flex gap-2">
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  currentPage === 1
                    ? 'bg-gray-200 text-muted cursor-not-allowed'
                    : 'bg-blue-600 text-on-dark hover:bg-blue-700'
                }`}
              >
                上一页
              </button>
              <div className="px-4 py-2 text-sm text-primary">
                第 {currentPage} / {result.totalPages} 页
              </div>
              <button
                onClick={handleNextPage}
                disabled={currentPage >= result.totalPages}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  currentPage >= result.totalPages
                    ? 'bg-gray-200 text-muted cursor-not-allowed'
                    : 'bg-blue-600 text-on-dark hover:bg-blue-700'
                }`}
              >
                下一页
              </button>
            </div>
          </div>
        )}

        {/* 统计信息 */}
        {result.totalPages <= 1 && result.total > 0 && (
          <div className="mt-4 text-sm text-secondary">
            共 {result.total} 个商品
          </div>
        )}
      </div>
    </div>
  )
}
