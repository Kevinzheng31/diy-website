'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createProduct, CreateProductData } from '@/lib/supabase/products'
import { supabase } from '@/lib/supabaseClient'
import ImageUpload from '@/components/admin/ImageUpload'

// 表单状态类型（避免与浏览器原生 FormData 冲突）
type ProductFormState = {
  name: string
  description: string
  category_id: string  // 改为 category_id (UUID)
  price_original: string
  price_current: string
  stock: string
  status: 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'  // 统一商品状态枚举
  scheduled_at: string  // 定时上架时间（仅当status=SCHEDULED时使用）
  image_url: string  // 商品图片 URL（必填）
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

interface Category {
  id: string
  name: string
  slug?: string
  created_at?: string
}

export default function NewProductPage() {
  const router = useRouter()
  const [formData, setFormData] = useState<ProductFormState>({
    name: '',
    description: '',
    category_id: '',  // 改为 category_id
    price_original: '',
    price_current: '',
    stock: '0',
    status: 'ON_SALE',  // 默认上架
    scheduled_at: '',  // 定时上架时间
    image_url: '',  // 商品图片 URL
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)

  // 加载分类列表
  useEffect(() => {
    async function loadCategories() {
      try {
        setCategoriesLoading(true)
        
        // 直接从 Supabase 查询 categories 表，按 name 排序
        const { data, error } = await supabase
          .from('categories')
          .select('id, name')
          .order('name', { ascending: true })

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

    // 验证 image_url（必填）
    if (!formData.image_url.trim()) {
      newErrors.image_url = '请上传商品图片'
      console.warn('验证失败: 请上传商品图片')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // 处理返回按钮
  const handleBack = () => {
    console.log('返回上一页')
    try {
      router.back()
    } catch (error) {
      // 如果 router.back() 失败，跳转到商品列表
      router.push('/admin/products')
    }
  }

  // 处理表单提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    // 验证表单
    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      // 构建提交数据
      // 处理 category_id：空字符串转换为 null，否则使用 trim 后的值
      const categoryId = formData.category_id.trim() || null
      
      // 如果状态是SCHEDULED，必须提供scheduled_at
      if (formData.status === 'SCHEDULED' && !formData.scheduled_at.trim()) {
        setErrors({ ...errors, status: '定时上架必须填写上架时间' })
        setIsLoading(false)
        return
      }

      const productData: any = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        category_id: categoryId, // 保存 category_id (UUID) 或 null
        price_original: formData.price_original.trim()
          ? parseFloat(formData.price_original)
          : null,
        price_current: parseFloat(formData.price_current),
        stock: parseInt(formData.stock),
        status: formData.status,
        image_url: formData.image_url.trim() || null, // 商品图片 URL
        specs: null, // 暂时不处理规格
      }
      
      // 只有SCHEDULED状态才设置scheduled_at
      if (formData.status === 'SCHEDULED') {
        productData.scheduled_at = new Date(formData.scheduled_at).toISOString()
      }
      
      console.log('提交商品数据，category_id:', categoryId)

      // 调用 Supabase 插入数据
      const createdProduct = await createProduct(productData)

      console.log('商品创建成功:', createdProduct)

      // 成功后跳转回商品列表
      router.push('/admin/products')
    } catch (err: any) {
      console.error('创建商品失败:', err)
      setSubmitError(err.message || '创建商品失败，请稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题和返回按钮 */}
        <div className="mb-6">
          <button
            onClick={handleBack}
            className="text-secondary hover:text-primary font-medium mb-4 inline-flex items-center gap-1 transition-colors"
          >
            <span>⬅</span>
            <span>返回</span>
          </button>
          <h1 className="section-title text-3xl font-bold mt-2">添加商品</h1>
        </div>

        {/* 表单 */}
        <div className="surface-elevated rounded-lg shadow-md border border-gray-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 提交错误提示 */}
            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-600 text-sm">{submitError}</p>
              </div>
            )}

            {/* 商品名称 */}
            <div>
              <label className="block text-sm font-medium text-primary mb-2">
                商品名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`form-input w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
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
              <label className="block text-sm font-medium text-primary mb-2">
                商品描述
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="form-input w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="请输入商品描述（可选）"
              />
            </div>

            {/* 商品图片 */}
            <div>
              <label className="block text-sm font-medium text-primary mb-2">
                商品图片 <span className="text-red-500">*</span>
              </label>
              <ImageUpload
                value={formData.image_url}
                onChange={(url) => setFormData(prev => ({ ...prev, image_url: url }))}
                bucket="product-images"
                error={errors.image_url}
                required
              />
            </div>

            {/* 分类 */}
            <div>
              <label className="block text-sm font-medium text-primary mb-2">
                分类 <span className="text-red-500">*</span>
              </label>
              {categoriesLoading ? (
                <div className="w-full px-4 py-2 surface-variant text-muted border border-gray-300 rounded-lg">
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
                    className={`form-input w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.category_id ? 'border-red-300' : 'border-gray-300'
                    }`}
                    required
                  >
                    <option value="">请选择分类</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {errors.category_id && (
                    <p className="mt-1 text-sm text-red-600">{errors.category_id}</p>
                  )}
                </>
              )}
            </div>

            {/* 价格 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 原价 */}
              <div>
                <label className="block text-sm font-medium text-primary mb-2">
                  原价
                </label>
                <input
                  type="number"
                  name="price_original"
                  value={formData.price_original}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className={`form-input w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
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
                <label className="block text-sm font-medium text-primary mb-2">
                  当前价格 <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="price_current"
                  value={formData.price_current}
                  onChange={handleChange}
                  step="0.01"
                  min="0.01"
                  className={`form-input w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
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
              <label className="block text-sm font-medium text-primary mb-2">
                库存 <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                min="0"
                className={`form-input w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.stock ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="0"
                required
              />
              {errors.stock && (
                <p className="mt-1 text-sm text-red-600">{errors.stock}</p>
              )}
            </div>

            {/* 状态 */}
            <div>
              <label className="block text-sm font-medium text-primary mb-2">
                状态 <span className="text-red-500">*</span>
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={(e) => {
                  const newStatus = e.target.value as 'ON_SALE' | 'OFF_SALE' | 'SOLD_OUT' | 'SCHEDULED'
                  setFormData({ ...formData, status: newStatus })
                  // 如果切换到非SCHEDULED状态，清空scheduled_at
                  if (newStatus !== 'SCHEDULED') {
                    setFormData(prev => ({ ...prev, scheduled_at: '' }))
                  }
                }}
                className="form-input w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="ON_SALE">上架</option>
                <option value="OFF_SALE">下架</option>
                <option value="SOLD_OUT">售空</option>
                <option value="SCHEDULED">定时上架</option>
              </select>
              {errors.status && (
                <p className="mt-1 text-sm text-red-600">{errors.status}</p>
              )}
            </div>

            {/* 定时上架时间（仅当status=SCHEDULED时显示） */}
            {formData.status === 'SCHEDULED' && (
              <div>
                <label className="block text-sm font-medium text-primary mb-2">
                  上架时间 <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  name="scheduled_at"
                  value={formData.scheduled_at}
                  onChange={handleChange}
                  className="form-input w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  min={new Date().toISOString().slice(0, 16)}
                />
                <p className="mt-1 text-sm text-gray-500">选择商品自动上架的时间</p>
              </div>
            )}

            {/* 提交按钮 */}
            <div className="flex gap-4 pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                  isLoading
                    ? 'bg-gray-300 text-muted cursor-not-allowed'
                    : 'bg-blue-600 text-on-dark hover:bg-blue-700'
                }`}
              >
                {isLoading ? '创建中...' : '创建商品'}
              </button>
              <Link
                href="/admin/products"
                className="px-6 py-3 bg-gray-200 text-primary rounded-lg hover:bg-gray-300 transition-colors font-semibold"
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
