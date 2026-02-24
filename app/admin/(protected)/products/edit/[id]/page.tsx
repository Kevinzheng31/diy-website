'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { getProductById, updateProduct, Product, UpdateProductData } from '@/lib/supabase/products'
import { supabase } from '@/lib/supabaseClient'
import ImageUpload from '@/components/admin/ImageUpload'

// 表单状态类型（避免与浏览器原生 FormData 冲突）
// P0 状态枚举统一：draft / active / archived
type ProductFormState = {
  name: string
  description: string
  category_id: string  // 改为 category_id (UUID)
  brand: string
  price_original: string
  price_current: string
  stock: string
  status: 'draft' | 'active' | 'archived'  // P0 统一状态枚举
  main_image_url: string
  gallery: string[]  // 图片画廊数组
}

interface Category {
  id: string
  name: string
  slug?: string
  domain?: 'part' | 'build' | 'peripheral'
  created_at?: string
}

interface FormErrors {
  name?: string
  category_id?: string  // 改为 category_id
  price_current?: string
  stock?: string
  price_original?: string
  image_url?: string  // 图片错误
  status?: string  // 状态错误
}

export default function EditProductPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [product, setProduct] = useState<Product | null>(null)
  const [formData, setFormData] = useState<ProductFormState>({
    name: '',
    description: '',
    category_id: '',  // 改为 category_id
    brand: '',
    price_original: '',
    price_current: '',
    stock: '0',
    status: 'active',  // P0: 默认上架
    main_image_url: '',
    gallery: [],
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [uploading, setUploading] = useState(false)  // 图片上传状态

  // 加载分类列表
  useEffect(() => {
    async function loadCategories() {
      try {
        setCategoriesLoading(true)
        
        // 直接从 Supabase 查询 categories 表，按 domain 和 sort_order 排序
        // P1-1 修复：字段名统一为 sort_order（数据库真实字段）
        const { data, error } = await supabase
          .from('categories')
          .select('id, name, domain, sort_order')
          .order('domain', { ascending: true })
          .order('sort_order', { ascending: true })

        if (error) {
          console.error('获取分类列表失败:', error)
          console.error('错误详情:', JSON.stringify(error, null, 2))
          // 注意：这里不设置 submitError，因为会干扰其他错误提示
          // 只在控制台记录错误，让用户看到空的分类列表
          return
        }

        if (data && Array.isArray(data)) {
          console.log('分类列表加载成功，共', data.length, '个分类')
          setCategories(data)
        } else {
          console.warn('分类列表数据格式不正确:', data)
        }
      } catch (err: any) {
        console.error('加载分类列表异常:', err)
        console.error('异常详情:', err.message, err.stack)
      } finally {
        setCategoriesLoading(false)
      }
    }

    loadCategories()
  }, [])

  // 加载商品数据
  useEffect(() => {
    async function loadProduct() {
      try {
        setIsLoading(true)
        console.log('加载商品', id)
        
        const productData = await getProductById(id)

        if (!productData) {
          setSubmitError('商品不存在')
          setIsLoading(false)
          return
        }

        setProduct(productData)
        // 上下线统一使用 is_active，兼容旧状态 active 与新状态 on_shelf
        const rawStatus = (productData as any).status as string | undefined
        const isActive = (productData as any).is_active ?? (rawStatus === 'active' || rawStatus === 'on_shelf')
        let normalizedStatus: 'draft' | 'active' | 'archived' = isActive ? 'active' : 'draft'
        if (rawStatus === 'archived') normalizedStatus = 'archived'
        if (normalizedStatus === 'active' && (productData.stock ?? 0) <= 0) normalizedStatus = 'draft'

        setFormData({
          name: productData.name || '',
          description: productData.description || '',
          category_id: productData.category_id || '', // 使用 category_id (UUID)
          brand: productData.brand || '',
          price_original: productData.price_original?.toString() || '',
          price_current: productData.price_current?.toString() || '',
          stock: productData.stock?.toString() || '0',
          status: normalizedStatus,
          // 图片字段：优先使用 main_image_url，否则使用 image_url（兼容旧数据）
          main_image_url: productData.main_image_url || productData.image_url || '',
          gallery: Array.isArray(productData.gallery) ? productData.gallery : [],
        })
      } catch (err: any) {
        console.error('加载商品失败:', err)
        setSubmitError(err.message || '加载商品失败，请稍后重试')
      } finally {
        setIsLoading(false)
      }
    }

    if (id) {
      loadProduct()
    }
  }, [id])

  // 注意：图片上传功能已移至 ImageUpload 组件，这里保留兼容代码

  // 处理输入变化
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    // 清除该字段的错误
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
    setSubmitError(null)
  }

  // 验证表单
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    // 验证 name
    if (!formData.name.trim()) {
      newErrors.name = '商品名称不能为空'
      console.warn('验证失败: 商品名称不能为空')
    }

    // 验证 category_id（必填）
    if (!formData.category_id.trim()) {
      newErrors.category_id = '请选择商品分类'
      console.warn('验证失败: 请选择商品分类')
    }

    // 验证 price_current
    const priceCurrent = parseFloat(formData.price_current)
    if (!formData.price_current.trim()) {
      newErrors.price_current = '当前价格不能为空'
      console.warn('验证失败: 当前价格不能为空')
    } else if (isNaN(priceCurrent) || priceCurrent <= 0) {
      newErrors.price_current = '当前价格必须大于 0'
      console.warn('验证失败: 当前价格必须大于 0')
    }

    // 验证 stock
    const stock = parseInt(formData.stock)
    if (!formData.stock.trim()) {
      newErrors.stock = '库存不能为空'
      console.warn('验证失败: 库存不能为空')
    } else if (isNaN(stock) || stock < 0) {
      newErrors.stock = '库存不能为负数'
      console.warn('验证失败: 库存不能为负数')
    }

    // 验证 price_original（如果存在）
    if (formData.price_original.trim()) {
      const priceOriginal = parseFloat(formData.price_original)
      if (isNaN(priceOriginal)) {
        newErrors.price_original = '原价必须是有效数字'
        console.warn('验证失败: 原价必须是有效数字')
      } else if (priceOriginal < priceCurrent) {
        newErrors.price_original = '原价不能小于当前价格'
        console.warn('验证失败: 原价不能小于当前价格')
      }
    }

    // 验证 image_url（必填）- 使用 main_image_url 作为 image_url
    if (!formData.main_image_url.trim()) {
      newErrors.image_url = '请上传商品图片'
      console.warn('验证失败: 请上传商品图片')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // 处理返回按钮
  const handleBack = () => {
    console.log('返回商品列表页')
    // 直接跳转到商品列表页，避免浏览器历史记录导致的循环问题
    router.push('/admin/products')
  }

  // 处理表单提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    // 验证表单
    if (!validateForm()) {
      return
    }

    setIsSaving(true)

    try {
      // 构建更新数据
      // 处理 category_id：空字符串转换为 null，否则使用 trim 后的值
      const categoryId = formData.category_id.trim() || null
      
      // 使用 API 更新（支持图片字段）
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // P0 修复：库存 = 0 时不允许上架
      const stockValue = parseInt(formData.stock)
      if (formData.status === 'active' && stockValue <= 0) {
        setErrors({ ...errors, status: '库存为 0 时无法上架商品，请先补充库存' })
        setIsSaving(false)
        return
      }

      const selectedCategory = categories.find(c => c.id === categoryId)
      const domain = selectedCategory?.domain || 'parts'

      const updateData: any = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        category_id: categoryId,
        domain,
        brand: formData.brand.trim() || null,
        price_original: formData.price_original.trim()
          ? parseFloat(formData.price_original)
          : null,
        price_current: parseFloat(formData.price_current),
        stock: stockValue,
        is_active: formData.status === 'active',  // 统一上下线字段
        image_url: formData.main_image_url.trim() || null,
        main_image_url: formData.main_image_url.trim() || null,
        gallery: formData.gallery.filter(url => url.trim() !== ''),
        scheduled_at: null,
      }
      
      console.log('提交更新数据，category_id:', categoryId, 'domain:', domain)

      // 调用 API 更新
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(updateData),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '更新失败')
      }

      const updatedProduct = result.data

      console.log('商品更新成功:', updatedProduct)
      
      // 保存成功后使用 replace 跳转到商品列表页，不保留编辑页在历史记录中
      router.replace('/admin/products')
    } catch (err: any) {
      console.error('更新失败', err)
      setSubmitError(err.message || '更新商品失败，请稍后重试')
    } finally {
      setIsSaving(false)
    }
  }

  // 加载状态
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">加载中...</p>
          </div>
        </div>
      </div>
    )
  }

  // 商品不存在
  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">商品不存在</h1>
            <p className="text-gray-600 mb-6">抱歉，您要编辑的商品不存在或已被删除。</p>
            <Link
              href="/admin/products"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              返回商品列表
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题和返回按钮 */}
        <div className="mb-6">
          <button
            onClick={handleBack}
            className="text-gray-600 hover:text-gray-900 font-medium mb-4 inline-flex items-center gap-1 transition-colors"
          >
            <span>⬅</span>
            <span>返回</span>
          </button>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">编辑商品</h1>
        </div>

        {/* 表单 */}
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 提交错误提示 */}
            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-600 text-sm">{submitError}</p>
              </div>
            )}

            {/* 商品名称 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                商品名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`w-full px-4 py-2 bg-white text-gray-900 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.name ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="请输入商品名称"
                required
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            {/* 商品描述 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                商品描述
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="请输入商品描述（可选）"
              />
            </div>

            {/* 商品图片 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                商品图片 <span className="text-red-500">*</span>
              </label>
              <ImageUpload
                value={formData.main_image_url}
                onChange={(url) => setFormData(prev => ({ ...prev, main_image_url: url }))}
                bucket="product-images"
                error={errors.image_url}
                required
              />
            </div>

            {/* 分类和品牌 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 分类 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  分类 <span className="text-red-500">*</span>
                </label>
                {categoriesLoading ? (
                  <div className="w-full px-4 py-2 bg-gray-100 text-gray-500 border border-gray-300 rounded-lg">
                    加载分类中...
                  </div>
                ) : categories.length === 0 ? (
                  <div className="w-full px-4 py-2 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg">
                    无法加载分类列表，请检查 Supabase 连接或 RLS 策略
                  </div>
                ) : (
                  <>
                    <select
                      name="category_id"
                      value={formData.category_id}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 bg-white text-gray-900 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.category_id ? 'border-red-300' : 'border-gray-300'
                      }`}
                      required
                    >
                      <option value="">请选择分类</option>
                      {/* 电脑配件分组 */}
                      <optgroup label="电脑配件">
                        {categories.filter(c => c.domain === 'part').map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </optgroup>
                      {/* 整机配置分组 */}
                      <optgroup label="整机配置">
                        {categories.filter(c => c.domain === 'build').map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </optgroup>
                      {/* 外设设备分组 */}
                      <optgroup label="外设设备">
                        {categories.filter(c => c.domain === 'peripheral').map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    {errors.category_id && (
                      <p className="mt-1 text-sm text-red-600">{errors.category_id}</p>
                    )}
                  </>
                )}
              </div>

              {/* 品牌 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  品牌
                </label>
                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="请输入品牌（可选）"
                />
              </div>
            </div>

            {/* 价格 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 原价 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  原价
                </label>
                <input
                  type="number"
                  name="price_original"
                  value={formData.price_original}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className={`w-full px-4 py-2 bg-white text-gray-900 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.price_original ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="0.00"
                />
                {errors.price_original && (
                  <p className="mt-1 text-sm text-red-600">{errors.price_original}</p>
                )}
              </div>

              {/* 当前价格 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  当前价格 <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="price_current"
                  value={formData.price_current}
                  onChange={handleChange}
                  step="0.01"
                  min="0.01"
                  className={`w-full px-4 py-2 bg-white text-gray-900 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.price_current ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="0.00"
                  required
                />
                {errors.price_current && (
                  <p className="mt-1 text-sm text-red-600">{errors.price_current}</p>
                )}
              </div>
            </div>

            {/* 库存 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                库存 <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                min="0"
                className={`w-full px-4 py-2 bg-white text-gray-900 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.stock ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="0"
                required
              />
              {errors.stock && (
                <p className="mt-1 text-sm text-red-600">{errors.stock}</p>
              )}
            </div>

            {/* 状态 - P0 统一状态枚举：draft / active / archived */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                状态 <span className="text-red-500">*</span>
              </label>
              {(() => {
                const stockValue = parseInt(formData.stock) || 0
                const isStockZero = stockValue <= 0
                
                return (
                  <>
                    <select
                      name="status"
                      value={isStockZero ? 'draft' : formData.status}
                      onChange={(e) => {
                        const newStatus = e.target.value as 'draft' | 'active' | 'archived'
                        setFormData({ ...formData, status: newStatus })
                        // 清除状态错误
                        if (errors.status) {
                          setErrors(prev => ({ ...prev, status: undefined }))
                        }
                      }}
                      disabled={isStockZero}
                      className={`w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        isStockZero ? 'bg-gray-100 cursor-not-allowed' : ''
                      }`}
                      required
                    >
                      <option value="active" disabled={isStockZero}>上架</option>
                      <option value="draft">草稿</option>
                      <option value="archived">已归档</option>
                    </select>
                    {isStockZero && (
                      <p className="mt-1 text-sm text-orange-600">
                        库存为 0，商品已自动设为草稿。请先补充库存后再上架。
                      </p>
                    )}
                    {errors.status && (
                      <p className="mt-1 text-sm text-red-600">{errors.status}</p>
                    )}
                  </>
                )
              })()}
            </div>

            {/* 提交按钮 */}
            <div className="flex gap-4 pt-4">
              <button
                type="submit"
                disabled={isSaving}
                className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                  isSaving
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isSaving ? '保存中...' : '保存'}
              </button>
              <Link
                href="/admin/products"
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
              >
                取消
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

