'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPriceUSD } from '@/utils/price'
import { Plus, Pencil, Trash2, ArrowLeft, Image as ImageIcon } from 'lucide-react'

interface PcBuild {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  cover_image: string | null
  category_id?: string | null
  price: number
  price_original: number | null
  price_current: number | null
  order_index: number
  is_active: boolean
  spec: Record<string, string> | null
  created_at: string
  updated_at: string
}

interface CategoryOption {
  id: string
  name: string
  slug: string
  domain: string
}

interface ApiResponse<T> {
  data: T
  error: string | { message?: string } | null
}

interface FormData {
  title: string
  title_en: string
  subtitle: string
  subtitle_en: string
  description: string
  description_en: string
  cover_image: string
  category_id: string
  price_original: number
  price_current: number
  order_index: number
  is_active: boolean
  spec: {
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
}

const initialFormData: FormData = {
  title: '',
  title_en: '',
  subtitle: '',
  subtitle_en: '',
  description: '',
  description_en: '',
  cover_image: '',
  category_id: '',
  price_original: 0,
  price_current: 0,
  order_index: 0,
  is_active: true,
  spec: {
    cpu: '',
    gpu: '',
    motherboard: '',
    memory: '',
    storage: '',
    psu: '',
    cooler: '',
    case: '',
    case_fans: '',
  },
}

export default function PcBuildsPage() {
  const [builds, setBuilds] = useState<PcBuild[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingBuild, setEditingBuild] = useState<PcBuild | null>(null)
  const [deletingBuild, setDeletingBuild] = useState<PcBuild | null>(null)
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)

  const categoriesMap = useMemo(() => {
    const map = new Map<string, CategoryOption>()
    categories.forEach((item) => map.set(item.id, item))
    return map
  }, [categories])

  const getBuildCategoryId = (build: PcBuild): string => {
    if (typeof build.category_id === 'string' && build.category_id.trim()) {
      return build.category_id.trim()
    }
    const spec = build.spec as Record<string, unknown> | null
    const fromSpec = spec?._category_id
    return typeof fromSpec === 'string' ? fromSpec : ''
  }

  const getBuildPrices = (build: PcBuild): { current: number; original: number } => {
    const spec = build.spec as Record<string, unknown> | null
    const specCurrent = typeof spec?._price_current === 'string' ? Number(spec._price_current) : NaN
    const specOriginal = typeof spec?._price_original === 'string' ? Number(spec._price_original) : NaN

    const current = Number.isFinite(specCurrent)
      ? specCurrent
      : (build.price_current ?? build.price ?? 0)
    const original = Number.isFinite(specOriginal)
      ? specOriginal
      : (build.price_original ?? current)

    return { current, original }
  }

  const parseApiResponse = async <T,>(response: Response, fallbackMessage: string): Promise<T> => {
    const contentType = response.headers.get('content-type') || ''
    const rawText = await response.text()

    if (!contentType.toLowerCase().includes('application/json')) {
      const preview = rawText.slice(0, 120).replace(/\s+/g, ' ').trim()
      throw new Error(`${fallbackMessage} (HTTP ${response.status})${preview ? `: ${preview}` : ''}`)
    }

    let payload: any
    try {
      payload = rawText ? JSON.parse(rawText) : {}
    } catch {
      throw new Error(`${fallbackMessage} (HTTP ${response.status}): invalid JSON`)
    }

    if (!response.ok) {
      const message = payload?.error?.message || payload?.error || payload?.message || `${fallbackMessage} (HTTP ${response.status})`
      throw new Error(message)
    }

    return payload as T
  }

  const loadBuilds = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) throw new Error('请先登录管理员账号')

    const response = await fetch('/api/admin/recommendations', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })

    const result = await parseApiResponse<ApiResponse<PcBuild[] | null>>(response, '加载装机方案失败')
    setBuilds(result.data || [])
  }

  const loadCategories = async () => {
    const response = await fetch('/api/categories?domain=builds')
    const result = await parseApiResponse<ApiResponse<CategoryOption[] | null>>(response, '加载分类失败')
    setCategories((result.data || []).filter((item) => item.domain === 'build' || item.domain === 'builds'))
  }

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      await Promise.all([loadBuilds(), loadCategories()])
    } catch (err: any) {
      setError(err.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleImageUpload = async (file: File) => {
    try {
      setUploading(true)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('请先登录管理员账号')

      const uploadFormData = new FormData()
      uploadFormData.append('file', file)
      uploadFormData.append('bucket', 'build-images')

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: uploadFormData,
      })

      const result = await parseApiResponse<ApiResponse<{ url: string }>>(response, '上传图片失败')
      setFormData((prev) => ({ ...prev, cover_image: result.data.url }))
    } catch (err: any) {
      alert(err.message || '上传图片失败')
    } finally {
      setUploading(false)
    }
  }

  const handleCreate = () => {
    setEditingBuild(null)
    setFormData({
      ...initialFormData,
      order_index: builds.length > 0 ? Math.max(...builds.map((b) => b.order_index)) + 1 : 0,
      category_id: categories[0]?.id || '',
    })
    setDialogOpen(true)
  }

  const handleEdit = (build: PcBuild) => {
    setEditingBuild(build)
    const spec = build.spec || {}
    const { current, original } = getBuildPrices(build)

    setFormData({
      title: build.title,
      title_en: (build as any).title_en || '',
      subtitle: build.subtitle || '',
      subtitle_en: (build as any).subtitle_en || '',
      description: build.description || '',
      description_en: (build as any).description_en || '',
      cover_image: build.cover_image || '',
      category_id: getBuildCategoryId(build) || categories[0]?.id || '',
      price_current: current,
      price_original: original,
      order_index: build.order_index,
      is_active: build.is_active,
      spec: {
        cpu: spec.cpu || '',
        gpu: spec.gpu || '',
        motherboard: spec.motherboard || '',
        memory: spec.memory || '',
        storage: spec.storage || '',
        psu: spec.psu || '',
        cooler: spec.cooler || '',
        case: spec.case || '',
        case_fans: spec.case_fans || '',
      },
    })

    setDialogOpen(true)
  }

  const handleToggleStatus = async (build: PcBuild, nextActive: boolean) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('请先登录管理员账号')

      const response = await fetch(`/api/admin/recommendations/${build.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ is_active: nextActive }),
      })

      const result = await parseApiResponse<ApiResponse<PcBuild>>(response, '状态更新失败')
      setBuilds((prev) => prev.map((item) => (item.id === build.id ? (result.data as PcBuild) : item)))
    } catch (err: any) {
      alert(err.message || '状态更新失败')
    }
  }

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      alert('请填写方案标题')
      return
    }

    if (!formData.category_id) {
      alert('请选择分类')
      return
    }

    if (formData.price_current < 0 || formData.price_original < 0) {
      alert('价格不能为负数')
      return
    }

    if (formData.price_original < formData.price_current) {
      alert('原价必须大于或等于现价')
      return
    }

    try {
      setSubmitting(true)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('请先登录管理员账号')

      const submitData = {
        title: formData.title.trim(),
        title_en: formData.title_en.trim() || null,
        subtitle: formData.subtitle.trim() || null,
        subtitle_en: formData.subtitle_en.trim() || null,
        description: formData.description.trim() || null,
        description_en: formData.description_en.trim() || null,
        cover_image: formData.cover_image.trim() || null,
        category_id: formData.category_id,
        price_original: formData.price_original,
        price_current: formData.price_current,
        price: formData.price_current,
        order_index: formData.order_index,
        is_active: formData.is_active,
      }

      const url = editingBuild ? `/api/admin/recommendations/${editingBuild.id}` : '/api/admin/recommendations'
      const method = editingBuild ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(submitData),
      })

      await parseApiResponse(response, '保存失败')
      setDialogOpen(false)
      await loadBuilds()
    } catch (err: any) {
      alert(err.message || '保存失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingBuild) return

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('请先登录管理员账号')

      const response = await fetch(`/api/admin/recommendations/${deletingBuild.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })

      await parseApiResponse(response, '删除失败')
      setDeleteDialogOpen(false)
      setDeletingBuild(null)
      await loadBuilds()
    } catch (err: any) {
      alert(err.message || '删除失败')
    }
  }

  const renderPrice = (build: PcBuild) => {
    const { current, original } = getBuildPrices(build)
    const discounted = current < original

    if (!discounted) {
      return <span className="font-mono">{formatPriceUSD(current)}</span>
    }

    const offPercent = Math.round(((original - current) / original) * 100)

    return (
      <div className="flex flex-col items-end gap-1">
        <span className="font-mono font-semibold text-foreground">{formatPriceUSD(current)}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground line-through">{formatPriceUSD(original)}</span>
          <Badge variant="secondary" className="text-xs">-{offPercent}%</Badge>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">装机方案管理</h1>
          </div>
          <p className="text-sm text-muted-foreground">管理前台展示的装机推荐方案。</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          新建方案
        </Button>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>方案列表</CardTitle>
          <CardDescription>
            共 {builds.length} 条，其中上架 {builds.filter((b) => b.is_active).length} 条
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[72px]">排序</TableHead>
                <TableHead className="w-[88px]">封面</TableHead>
                <TableHead>标题</TableHead>
                <TableHead className="w-[140px]">分类</TableHead>
                <TableHead>副标题</TableHead>
                <TableHead className="text-right">价格</TableHead>
                <TableHead className="w-[188px]">状态</TableHead>
                <TableHead className="w-[120px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {builds.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">暂无数据</TableCell>
                </TableRow>
              ) : (
                builds.map((build) => (
                  <TableRow key={build.id}>
                    <TableCell className="font-mono text-muted-foreground">{build.order_index}</TableCell>
                    <TableCell>
                      {build.cover_image ? (
                        <img src={build.cover_image} alt={build.title} className="h-10 w-16 rounded object-cover" />
                      ) : (
                        <div className="flex h-10 w-16 items-center justify-center rounded bg-muted">
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell><div className="font-medium">{build.title}</div></TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {(() => {
                          const categoryId = getBuildCategoryId(build)
                          return categoryId ? (categoriesMap.get(categoryId)?.name || '未知分类') : '-'
                        })()}
                      </span>
                    </TableCell>
                    <TableCell><div className="max-w-[220px] truncate text-sm text-muted-foreground">{build.subtitle || '-'}</div></TableCell>
                    <TableCell className="text-right">{renderPrice(build)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={build.is_active ? 'default' : 'secondary'}>{build.is_active ? '上架' : '下架'}</Badge>
                        <Button size="sm" variant={build.is_active ? 'outline' : 'default'} onClick={() => handleToggleStatus(build, !build.is_active)}>
                          {build.is_active ? '下架' : '上架'}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(build)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => { setDeletingBuild(build); setDeleteDialogOpen(true) }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBuild ? '编辑方案' : '新建方案'}</DialogTitle>
            <DialogDescription>填写方案信息并保存到数据库。</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="title">标题 *</Label>
                <Input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="title_en">英文标题（可选）</Label>
                <Input id="title_en" value={formData.title_en} onChange={(e) => setFormData({ ...formData, title_en: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category_id">分类 *</Label>
                <Select value={formData.category_id} onValueChange={(value) => setFormData({ ...formData, category_id: value })}>
                  <SelectTrigger id="category_id"><SelectValue placeholder="请选择分类" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((item) => (<SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="price_original">原价 *</Label>
                <Input id="price_original" type="number" min={0} step={0.01} value={formData.price_original} onChange={(e) => setFormData({ ...formData, price_original: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price_current">现价 *</Label>
                <Input id="price_current" type="number" min={0} step={0.01} value={formData.price_current} onChange={(e) => setFormData({ ...formData, price_current: parseFloat(e.target.value) || 0 })} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subtitle">副标题</Label>
              <Input id="subtitle" value={formData.subtitle} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subtitle_en">英文副标题（可选）</Label>
              <Input id="subtitle_en" value={formData.subtitle_en} onChange={(e) => setFormData({ ...formData, subtitle_en: e.target.value })} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Textarea id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description_en">英文描述（可选）</Label>
              <Textarea id="description_en" value={formData.description_en} onChange={(e) => setFormData({ ...formData, description_en: e.target.value })} rows={3} />
            </div>

            <div className="space-y-2">
              <Label>封面图片</Label>
              <div className="flex gap-2">
                <Input value={formData.cover_image} onChange={(e) => setFormData({ ...formData, cover_image: e.target.value })} placeholder="图片 URL" className="flex-1" />
                <Button type="button" variant="outline" disabled={uploading} onClick={() => document.getElementById('image-upload')?.click()}>{uploading ? '上传中...' : '上传'}</Button>
                <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleImageUpload(file) }} />
              </div>
              {formData.cover_image && (<img src={formData.cover_image} alt="preview" className="h-20 w-32 rounded border object-cover" />)}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="order_index">排序值</Label>
                <Input id="order_index" type="number" min={0} value={formData.order_index} onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value, 10) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="is_active">状态</Label>
                <Select value={formData.is_active ? 'true' : 'false'} onValueChange={(value) => setFormData({ ...formData, is_active: value === 'true' })}>
                  <SelectTrigger id="is_active"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">上架</SelectItem>
                    <SelectItem value="false">下架</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleSubmit} disabled={submitting}>{submitting ? '保存中...' : '保存'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              删除后不可恢复，确认删除该方案吗？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete}>删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}


