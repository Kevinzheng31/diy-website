'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ImageUpload from '@/components/admin/ImageUpload'
import { supabase } from '@/lib/supabaseClient'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

type Category = {
  id: string
  name: string
  domain: string
  parent_id: string | null
  sort_order: number
}

type FormState = {
  name: string
  name_en: string
  brand: string
  category_id: string
  price_original: string
  price_current: string
  stock: string
  description: string
  description_en: string
  subtitle: string
  subtitle_en: string
  currency: string
  domain: string
  type_code: string
  component_type: string
  main_image_url: string
  gallery_text: string
  is_active: boolean
}

type FormErrors = Partial<Record<'name' | 'category_id' | 'price_current' | 'price_original' | 'stock' | 'main_image_url', string>>

function normalizeUrl(value: string): string {
  return value.trim()
}

function parseGalleryUrls(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((item) => normalizeUrl(item))
    .filter(Boolean)
}

function dedupeUrls(urls: string[]): string[] {
  return urls.filter((url, index) => urls.indexOf(url) === index)
}

function buildImagePayload(mainImageUrl: string, galleryText: string, altSeed: string) {
  const normalizedMain = normalizeUrl(mainImageUrl)
  const galleryUrls = parseGalleryUrls(galleryText)
  const merged = dedupeUrls([normalizedMain, ...galleryUrls].filter(Boolean))

  const finalMain = normalizedMain || merged[0] || ''
  const finalGallery = merged.filter((url) => url !== finalMain)
  const images = [finalMain, ...finalGallery]
    .filter(Boolean)
    .map((url, index) => ({
      url,
      alt: altSeed || 'Product image',
      sort_order: index,
    }))

  return {
    main_image_url: finalMain || null,
    image_url: finalMain || null,
    gallery: finalGallery,
    images,
  }
}

export default function NewProductPage() {
  const router = useRouter()

  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [errors, setErrors] = useState<FormErrors>({})

  const [form, setForm] = useState<FormState>({
    name: '',
    name_en: '',
    brand: '',
    category_id: '',
    price_original: '',
    price_current: '',
    stock: '0',
    description: '',
    description_en: '',
    subtitle: '',
    subtitle_en: '',
    currency: 'USD',
    domain: '',
    type_code: '',
    component_type: '',
    main_image_url: '',
    gallery_text: '',
    is_active: true,
  })

  const groupedCategories = useMemo(() => {
    return {
      parts: categories.filter((c) => c.domain === 'parts'),
      builds: categories.filter((c) => c.domain === 'builds'),
      peripherals: categories.filter((c) => c.domain === 'peripherals'),
      other: categories.filter((c) => !['parts', 'builds', 'peripherals'].includes(c.domain)),
    }
  }, [categories])

  const selectedCategory = useMemo(
    () => categories.find((item) => item.id === form.category_id),
    [categories, form.category_id]
  )

  const effectiveDomain = useMemo(
    () => form.domain.trim() || selectedCategory?.domain || '',
    [form.domain, selectedCategory]
  )

  const discountPercent = useMemo(() => {
    const original = parseFloat(form.price_original)
    const current = parseFloat(form.price_current)
    if (!Number.isFinite(original) || !Number.isFinite(current) || original <= 0 || current >= original) {
      return null
    }
    return Math.round(((original - current) / original) * 100)
  }, [form.price_original, form.price_current])

  useEffect(() => {
    const loadCategories = async () => {
      try {
        setCategoriesLoading(true)
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.access_token) {
          setSubmitError('请先登录管理员账号')
          setCategories([])
          return
        }

        const response = await fetch('/api/admin/categories?active_only=true&flat=true', {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })
        const result = await response.json()

        if (!response.ok || !result?.ok || !Array.isArray(result?.data)) {
          setSubmitError(result?.error?.message || '加载分类失败')
          setCategories([])
          return
        }

        setCategories(
          result.data
            .map((item: any) => ({
              id: item.id,
              name: item.name,
              domain: item.domain,
              parent_id: item.parent_id ?? null,
              sort_order: Number(item.sort_order ?? 0),
            }))
            .sort((a: Category, b: Category) => {
              if (a.domain !== b.domain) return a.domain.localeCompare(b.domain)
              return a.sort_order - b.sort_order
            })
        )
      } catch (error) {
        console.error('Load categories failed:', error)
        setSubmitError('加载分类失败，请稍后重试')
      } finally {
        setCategoriesLoading(false)
      }
    }

    loadCategories()
  }, [])

  const handleFieldChange = (field: keyof FormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSubmitError(null)
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const validateForm = () => {
    const nextErrors: FormErrors = {}

    if (!form.name.trim()) {
      nextErrors.name = '商品名称不能为空'
    }

    if (!form.category_id.trim()) {
      nextErrors.category_id = '请选择商品分类'
    }

    if (!form.main_image_url.trim()) {
      nextErrors.main_image_url = '请上传主图'
    }

    const current = parseFloat(form.price_current)
    if (!form.price_current.trim() || Number.isNaN(current) || current <= 0) {
      nextErrors.price_current = '现价必须大于 0'
    }

    if (form.price_original.trim()) {
      const original = parseFloat(form.price_original)
      if (Number.isNaN(original) || original <= 0) {
        nextErrors.price_original = '原价必须是有效数字'
      } else if (!Number.isNaN(current) && original < current) {
        nextErrors.price_original = '原价不能低于现价'
      }
    }

    const stock = parseInt(form.stock, 10)
    if (Number.isNaN(stock) || stock < 0) {
      nextErrors.stock = '库存必须是大于等于 0 的整数'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!validateForm()) return

    try {
      setIsSubmitting(true)
      setSubmitError(null)

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.access_token) {
        throw new Error('请先登录管理员账号')
      }

      const imagePayload = buildImagePayload(form.main_image_url, form.gallery_text, form.name.trim())
      const priceCurrent = parseFloat(form.price_current)
      const priceOriginal = form.price_original.trim() ? parseFloat(form.price_original) : null
      const stock = parseInt(form.stock, 10)

      const payload = {
        name: form.name.trim(),
        name_en: form.name_en.trim() || null,
        brand: form.brand.trim() || null,
        category_id: form.category_id,
        price_original: priceOriginal,
        price_current: priceCurrent,
        price: priceCurrent,
        stock,
        description: form.description.trim() || null,
        description_en: form.description_en.trim() || null,
        subtitle: form.subtitle.trim() || null,
        subtitle_en: form.subtitle_en.trim() || null,
        currency: form.currency.trim() || 'USD',
        domain: effectiveDomain || null,
        type_code: form.type_code.trim() || null,
        component_type: form.component_type.trim() || null,
        is_active: form.is_active,
        main_image_url: imagePayload.main_image_url,
        image_url: imagePayload.image_url,
        gallery: imagePayload.gallery,
        images: imagePayload.images,
      }

      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok || !result?.ok || !result?.data?.id) {
        if (result?.error?.fields && typeof result.error.fields === 'object') {
          setErrors(result.error.fields)
        }
        throw new Error(result?.error?.message || '新增商品失败')
      }

      router.push(`/admin/products/edit/${result.data.id}`)
    } catch (error: any) {
      console.error('创建商品失败:', error)
      setSubmitError(error?.message || '新增商品失败，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen surface-variant">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-primary">新增商品</h1>
            <p className="text-sm text-muted mt-1">单页表单，直接写入 products 表</p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/admin/products">返回商品列表</Link>
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {submitError && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-6 text-sm text-red-700">{submitError}</CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>基础信息</CardTitle>
              <CardDescription>与 products 核心字段一一对应</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="name">商品名称</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  placeholder="例如：RTX 4070 Super"
                />
                {errors.name && <p className="text-xs text-red-600">{errors.name}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="brand">品牌</Label>
                <Input
                  id="brand"
                  value={form.brand}
                  onChange={(e) => handleFieldChange('brand', e.target.value)}
                  placeholder="例如：NVIDIA"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name_en">英文商品名（可选）</Label>
                <Input
                  id="name_en"
                  value={form.name_en}
                  onChange={(e) => handleFieldChange('name_en', e.target.value)}
                  placeholder="留空自动翻译"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subtitle">副标题</Label>
                <Input
                  id="subtitle"
                  value={form.subtitle}
                  onChange={(e) => handleFieldChange('subtitle', e.target.value)}
                  placeholder="可选"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subtitle_en">英文副标题（可选）</Label>
                <Input
                  id="subtitle_en"
                  value={form.subtitle_en}
                  onChange={(e) => handleFieldChange('subtitle_en', e.target.value)}
                  placeholder="留空自动翻译"
                />
              </div>

              <div className="md:col-span-2 space-y-2">
                <Label>商品分类</Label>
                <Select
                  value={form.category_id}
                  onValueChange={(value) => handleFieldChange('category_id', value)}
                  disabled={categoriesLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={categoriesLoading ? '分类加载中...' : '请选择分类'} />
                  </SelectTrigger>
                  <SelectContent>
                    {groupedCategories.parts.length > 0 && (
                      <>
                        {groupedCategories.parts.map((item) => (
                          <SelectItem key={item.id} value={item.id}>{`[配件] ${item.name}`}</SelectItem>
                        ))}
                      </>
                    )}
                    {groupedCategories.builds.map((item) => (
                      <SelectItem key={item.id} value={item.id}>{`[整机] ${item.name}`}</SelectItem>
                    ))}
                    {groupedCategories.peripherals.map((item) => (
                      <SelectItem key={item.id} value={item.id}>{`[外设] ${item.name}`}</SelectItem>
                    ))}
                    {groupedCategories.other.map((item) => (
                      <SelectItem key={item.id} value={item.id}>{`[${item.domain}] ${item.name}`}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category_id && <p className="text-xs text-red-600">{errors.category_id}</p>}
              </div>

              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="description">商品描述</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => handleFieldChange('description', e.target.value)}
                  rows={5}
                  placeholder="商品附加说明"
                />
              </div>

              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="description_en">英文描述（可选）</Label>
                <Textarea
                  id="description_en"
                  value={form.description_en}
                  onChange={(e) => handleFieldChange('description_en', e.target.value)}
                  rows={5}
                  placeholder="留空自动翻译"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>价格与库存</CardTitle>
              <CardDescription>折扣由 price_original 与 price_current 自动计算</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price_original">原价</Label>
                <Input
                  id="price_original"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price_original}
                  onChange={(e) => handleFieldChange('price_original', e.target.value)}
                />
                {errors.price_original && <p className="text-xs text-red-600">{errors.price_original}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="price_current">现价</Label>
                <Input
                  id="price_current"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price_current}
                  onChange={(e) => handleFieldChange('price_current', e.target.value)}
                />
                {errors.price_current && <p className="text-xs text-red-600">{errors.price_current}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="stock">库存</Label>
                <Input
                  id="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => handleFieldChange('stock', e.target.value)}
                />
                {errors.stock && <p className="text-xs text-red-600">{errors.stock}</p>}
              </div>

              <div className="md:col-span-3 text-sm text-muted-foreground">
                {discountPercent !== null
                  ? `当前折扣：${discountPercent}%（按原价与现价计算）`
                  : '当前无折扣（当现价 < 原价时自动视为有折扣）'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>图片</CardTitle>
              <CardDescription>统一写入 main_image_url / image_url / gallery / images</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>主图</Label>
                <ImageUpload
                  value={form.main_image_url}
                  onChange={(url) => handleFieldChange('main_image_url', url)}
                  bucket="product-images"
                  error={errors.main_image_url}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gallery">图集 URL（每行或逗号分隔）</Label>
                <Textarea
                  id="gallery"
                  value={form.gallery_text}
                  onChange={(e) => handleFieldChange('gallery_text', e.target.value)}
                  rows={4}
                  placeholder="https://.../a.jpg\nhttps://.../b.jpg"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>扩展字段</CardTitle>
              <CardDescription>可选：domain / type_code / component_type / currency</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="currency">货币</Label>
                <Input
                  id="currency"
                  value={form.currency}
                  onChange={(e) => handleFieldChange('currency', e.target.value)}
                  placeholder="USD"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="domain">域（可选，默认跟随分类）</Label>
                <Input
                  id="domain"
                  value={form.domain}
                  onChange={(e) => handleFieldChange('domain', e.target.value)}
                  placeholder={selectedCategory?.domain || 'parts/builds/peripherals'}
                />
                <p className="text-xs text-muted-foreground">当前生效域：{effectiveDomain || '未选择'}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type_code">类型编码</Label>
                <Input
                  id="type_code"
                  value={form.type_code}
                  onChange={(e) => handleFieldChange('type_code', e.target.value)}
                  placeholder="例如：gpu"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="component_type">组件类型</Label>
                <Input
                  id="component_type"
                  value={form.component_type}
                  onChange={(e) => handleFieldChange('component_type', e.target.value)}
                  placeholder="例如：显卡"
                />
              </div>

              <div className="md:col-span-2 flex items-center gap-3 pt-1">
                <Switch checked={form.is_active} onCheckedChange={(checked) => handleFieldChange('is_active', checked)} />
                <Label>上架状态（is_active）</Label>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-3">
              <Button variant="outline" asChild>
                <Link href="/admin/products">取消</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting || categoriesLoading}>
                {isSubmitting ? '提交中...' : '创建商品'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>
    </div>
  )
}

