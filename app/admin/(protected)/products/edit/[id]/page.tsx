'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import ImageUpload from '@/components/admin/ImageUpload'
import { getProductById, type Product } from '@/lib/supabase/products'
import { supabase } from '@/lib/supabaseClient'

type ProductStatus = 'draft' | 'active'

type Category = {
  id: string
  name: string
  domain?: string | null
  sort_order?: number | null
}

type ProductFormState = {
  name: string
  description: string
  category_id: string
  brand: string
  price_original: string
  price_current: string
  stock: string
  status: ProductStatus
  main_image_url: string
  gallery: string[]
}

type FormErrors = Partial<Record<'name' | 'category_id' | 'price_current' | 'stock' | 'price_original' | 'image_url' | 'status', string>>

type ProductImageItem = {
  url: string
  alt?: string
  sort_order?: number
}

function normalizeDomain(domain?: string | null): 'parts' | 'builds' | 'peripherals' {
  if (domain === 'part' || domain === 'parts') return 'parts'
  if (domain === 'build' || domain === 'builds') return 'builds'
  if (domain === 'peripheral' || domain === 'peripherals') return 'peripherals'
  return 'parts'
}

function normalizeImageUrl(input: unknown): string {
  if (typeof input === 'string') return input.trim()
  if (input && typeof input === 'object' && 'url' in input) {
    const maybe = (input as ProductImageItem).url
    return typeof maybe === 'string' ? maybe.trim() : ''
  }
  return ''
}

function buildImagesPayload(mainImageUrl: string, galleryUrls: string[], altText: string): ProductImageItem[] {
  const orderedUrls = [mainImageUrl, ...galleryUrls]
    .map((url) => url.trim())
    .filter(Boolean)
    .filter((url, index, arr) => arr.indexOf(url) === index)

  return orderedUrls.map((url, index) => ({
    url,
    alt: altText,
    sort_order: index,
  }))
}

export default function EditProductPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const productId = params?.id

  const [product, setProduct] = useState<Product | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)

  const [formData, setFormData] = useState<ProductFormState>({
    name: '',
    description: '',
    category_id: '',
    brand: '',
    price_original: '',
    price_current: '',
    stock: '0',
    status: 'draft',
    main_image_url: '',
    gallery: [],
  })

  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    const loadCategories = async () => {
      try {
        setCategoriesLoading(true)
        const { data, error } = await supabase
          .from('categories')
          .select('id, name, domain, sort_order')
          .order('domain', { ascending: true })
          .order('sort_order', { ascending: true })

        if (error) {
          console.error('加载分类失败:', error)
          return
        }
        setCategories(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error('分类加载异常:', error)
      } finally {
        setCategoriesLoading(false)
      }
    }

    loadCategories()
  }, [])

  useEffect(() => {
    const loadProduct = async () => {
      if (!productId) return
      try {
        setIsLoading(true)
        const productData = await getProductById(productId)

        if (!productData) {
          setSubmitError('未找到商品')
          return
        }

        setProduct(productData)

        const rawStatus = (productData as any).status as string | undefined
        const isActive = (productData as any).is_active ?? (rawStatus === 'active' || rawStatus === 'on_shelf')
        let status: ProductStatus = isActive ? 'active' : 'draft'
        if (status === 'active' && (productData.stock ?? 0) <= 0) status = 'draft'

        const imagesFromProduct = Array.isArray((productData as any).images)
          ? (productData as any).images.map((item: unknown) => normalizeImageUrl(item)).filter(Boolean)
          : []

        const fallbackMainImage = productData.main_image_url || productData.image_url || imagesFromProduct[0] || ''
        const galleryFromProduct = Array.isArray(productData.gallery)
          ? productData.gallery.map((item: unknown) => normalizeImageUrl(item)).filter(Boolean)
          : imagesFromProduct.filter((url: string) => url !== fallbackMainImage)

        setFormData({
          name: productData.name || '',
          description: productData.description || '',
          category_id: productData.category_id || '',
          brand: productData.brand || '',
          price_original: productData.price_original?.toString() || '',
          price_current: productData.price_current?.toString() || '',
          stock: productData.stock?.toString() || '0',
          status,
          main_image_url: fallbackMainImage,
          gallery: galleryFromProduct,
        })
      } catch (error: any) {
        console.error('加载商品失败:', error)
        setSubmitError(error?.message || '加载商品失败')
      } finally {
        setIsLoading(false)
      }
    }

    loadProduct()
  }, [productId])

  const groupedCategories = useMemo(() => {
    return {
      parts: categories.filter((c) => normalizeDomain(c.domain) === 'parts'),
      builds: categories.filter((c) => normalizeDomain(c.domain) === 'builds'),
      peripherals: categories.filter((c) => normalizeDomain(c.domain) === 'peripherals'),
    }
  }, [categories])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setSubmitError(null)
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  const validateForm = () => {
    const nextErrors: FormErrors = {}

    if (!formData.name.trim()) nextErrors.name = '商品名称不能为空'
    if (!formData.category_id.trim()) nextErrors.category_id = '请选择分类'

    if (!formData.price_current.trim()) {
      nextErrors.price_current = '请输入现价'
    } else {
      const priceCurrent = parseFloat(formData.price_current)
      if (Number.isNaN(priceCurrent) || priceCurrent <= 0) {
        nextErrors.price_current = '现价必须大于 0'
      }
    }

    if (!formData.stock.trim()) {
      nextErrors.stock = '请输入库存'
    } else {
      const stock = parseInt(formData.stock, 10)
      if (Number.isNaN(stock) || stock < 0) {
        nextErrors.stock = '库存不能为负数'
      }
    }

    if (formData.price_original.trim()) {
      const original = parseFloat(formData.price_original)
      const current = parseFloat(formData.price_current)
      if (Number.isNaN(original)) {
        nextErrors.price_original = '原价必须是有效数字'
      } else if (!Number.isNaN(current) && original < current) {
        nextErrors.price_original = '原价不能低于现价'
      }
    }

    if (!formData.main_image_url.trim()) {
      nextErrors.image_url = '请上传商品主图'
    }

    const stockValue = parseInt(formData.stock, 10)
    if (formData.status === 'active' && stockValue <= 0) {
      nextErrors.status = '库存为 0 时不能上架'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    if (!validateForm()) return

    try {
      setIsSaving(true)

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('请先登录管理员账号')

      const selectedCategory = categories.find((c) => c.id === formData.category_id)
      const domain = normalizeDomain(selectedCategory?.domain || (product as any)?.domain || null)
      const stock = parseInt(formData.stock, 10)

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        category_id: formData.category_id.trim() || null,
        domain,
        brand: formData.brand.trim() || null,
        price_original: formData.price_original.trim() ? parseFloat(formData.price_original) : null,
        price_current: parseFloat(formData.price_current),
        stock,
        is_active: formData.status === 'active',
        image_url: formData.main_image_url.trim() || null,
        main_image_url: formData.main_image_url.trim() || null,
        gallery: formData.gallery.map((url) => url.trim()).filter(Boolean),
        images: buildImagesPayload(
          formData.main_image_url,
          formData.gallery,
          formData.name.trim() || product?.name || '商品图片'
        ),
      }

      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      })

      const contentType = response.headers.get('content-type') || ''
      const result = contentType.includes('application/json')
        ? await response.json()
        : { error: '保存失败：服务端未返回 JSON' }

      if (!response.ok) {
        const message = typeof result?.error === 'object' ? result.error.message : result?.error
        throw new Error(message || '更新商品失败')
      }

      router.replace('/admin/products')
    } catch (error: any) {
      console.error('保存商品失败:', error)
      setSubmitError(error?.message || '更新商品失败')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-gray-600">加载中...</div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
            <h1 className="mb-4 text-2xl font-bold text-gray-900">未找到商品</h1>
            <p className="mb-6 text-gray-600">该商品不存在或已被删除。</p>
            <Link
              href="/admin/products"
              className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700"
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
        <div className="mb-6">
          <button
            onClick={() => router.push('/admin/products')}
            className="mb-4 inline-flex items-center gap-1 font-medium text-gray-600 transition-colors hover:text-gray-900"
          >
            <span>←</span>
            <span>返回</span>
          </button>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">编辑商品</h1>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-md">
          <form onSubmit={handleSubmit} className="space-y-6">
            {submitError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">{submitError}</div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">商品名称 *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`w-full rounded-lg border px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.name ? 'border-red-300' : 'border-gray-300'}`}
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">商品描述</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">商品主图 *</label>
              <ImageUpload
                value={formData.main_image_url}
                onChange={(url) => setFormData((prev) => ({ ...prev, main_image_url: url }))}
                bucket="product-images"
                error={errors.image_url}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">分类 *</label>
                {categoriesLoading ? (
                  <div className="rounded-lg border border-gray-300 bg-gray-100 px-4 py-2 text-gray-500">分类加载中...</div>
                ) : (
                  <select
                    name="category_id"
                    value={formData.category_id}
                    onChange={handleChange}
                    className={`w-full rounded-lg border px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.category_id ? 'border-red-300' : 'border-gray-300'}`}
                  >
                    <option value="">请选择分类</option>
                    <optgroup label="配件">
                      {groupedCategories.parts.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </optgroup>
                    <optgroup label="整机">
                      {groupedCategories.builds.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </optgroup>
                    <optgroup label="外设">
                      {groupedCategories.peripherals.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </optgroup>
                    {formData.category_id && !categories.some((c) => c.id === formData.category_id) && (
                      <optgroup label="历史分类">
                        <option value={formData.category_id}>当前分类（已停用/删除）</option>
                      </optgroup>
                    )}
                  </select>
                )}
                {errors.category_id && <p className="mt-1 text-sm text-red-600">{errors.category_id}</p>}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">品牌</label>
                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">原价</label>
                <input
                  type="number"
                  name="price_original"
                  value={formData.price_original}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className={`w-full rounded-lg border px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.price_original ? 'border-red-300' : 'border-gray-300'}`}
                />
                {errors.price_original && <p className="mt-1 text-sm text-red-600">{errors.price_original}</p>}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">现价 *</label>
                <input
                  type="number"
                  name="price_current"
                  value={formData.price_current}
                  onChange={handleChange}
                  step="0.01"
                  min="0.01"
                  className={`w-full rounded-lg border px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.price_current ? 'border-red-300' : 'border-gray-300'}`}
                />
                {errors.price_current && <p className="mt-1 text-sm text-red-600">{errors.price_current}</p>}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">库存 *</label>
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                min="0"
                className={`w-full rounded-lg border px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.stock ? 'border-red-300' : 'border-gray-300'}`}
              />
              {errors.stock && <p className="mt-1 text-sm text-red-600">{errors.stock}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">状态 *</label>
              <select
                name="status"
                value={(parseInt(formData.stock, 10) || 0) <= 0 ? 'draft' : formData.status}
                onChange={handleChange}
                disabled={(parseInt(formData.stock, 10) || 0) <= 0}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
              >
                <option value="active">上架</option>
                <option value="draft">下架</option>
              </select>
              {errors.status && <p className="mt-1 text-sm text-red-600">{errors.status}</p>}
            </div>

            <div className="flex gap-4 pt-4">
              <button
                type="submit"
                disabled={isSaving}
                className={`rounded-lg px-6 py-3 font-semibold transition-colors ${isSaving ? 'cursor-not-allowed bg-gray-300 text-gray-500' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
              >
                {isSaving ? '保存中...' : '保存'}
              </button>
              <Link
                href="/admin/products"
                className="rounded-lg bg-gray-200 px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-300"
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
