'use client'

import { useEffect, useState } from 'react'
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

// 推荐装机数据类型
interface PcBuild {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  cover_image: string | null
  price: number
  order_index: number
  is_active: boolean
  spec: Record<string, string> | null
  created_at: string
  updated_at: string
}

interface FormData {
  title: string
  subtitle: string
  description: string
  cover_image: string
  price: number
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
  subtitle: '',
  description: '',
  cover_image: '',
  price: 0,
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
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingBuild, setEditingBuild] = useState<PcBuild | null>(null)
  const [deletingBuild, setDeletingBuild] = useState<PcBuild | null>(null)
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)

  // 加载数据
  const loadBuilds = async () => {
    try {
      setLoading(true)
      setError(null)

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
      console.error('加载失败:', err)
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

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const uploadFormData = new FormData()
      uploadFormData.append('file', file)
      uploadFormData.append('bucket', 'build-images')

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: uploadFormData,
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

  // 打开新建对话框
  const handleCreate = () => {
    setEditingBuild(null)
    setFormData({
      ...initialFormData,
      order_index: builds.length > 0 ? Math.max(...builds.map(b => b.order_index)) + 1 : 0,
    })
    setDialogOpen(true)
  }

  // 打开编辑对话框
  const handleEdit = (build: PcBuild) => {
    setEditingBuild(build)
    const spec = build.spec || {}
    setFormData({
      title: build.title,
      subtitle: build.subtitle || '',
      description: build.description || '',
      cover_image: build.cover_image || '',
      price: build.price || 0,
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

  // 提交表单
  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      alert('请输入方案名称')
      return
    }

    try {
      setSubmitting(true)

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // 组装 spec JSON（只包含非空值）
      const spec: Record<string, string> = {}
      Object.entries(formData.spec).forEach(([key, value]) => {
        if (value && value.trim() !== '') {
          spec[key] = value.trim()
        }
      })

      const submitData = {
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim() || null,
        description: formData.description.trim() || null,
        cover_image: formData.cover_image.trim() || null,
        price: formData.price,
        order_index: formData.order_index,
        is_active: formData.is_active,
        spec,
      }

      const url = editingBuild
        ? `/api/admin/recommendations/${editingBuild.id}`
        : '/api/admin/recommendations'

      const response = await fetch(url, {
        method: editingBuild ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(submitData),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '操作失败')
      }

      setDialogOpen(false)
      loadBuilds()
    } catch (err: any) {
      console.error('提交失败:', err)
      alert(err.message || '操作失败')
    } finally {
      setSubmitting(false)
    }
  }

  // 删除
  const handleDelete = async () => {
    if (!deletingBuild) return

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      const response = await fetch(`/api/admin/recommendations/${deletingBuild.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '删除失败')
      }

      setDeleteDialogOpen(false)
      setDeletingBuild(null)
      loadBuilds()
    } catch (err: any) {
      console.error('删除失败:', err)
      alert(err.message || '删除失败')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">装机方案管理</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            管理装机中心的推荐配置方案
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          新建方案
        </Button>
      </div>

      {/* 错误提示 */}
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* 数据表格 */}
      <Card>
        <CardHeader>
          <CardTitle>方案列表</CardTitle>
          <CardDescription>
            共 {builds.length} 个方案，{builds.filter(b => b.is_active).length} 个已上架
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px]">排序</TableHead>
                <TableHead className="w-[80px]">封面</TableHead>
                <TableHead>方案名称</TableHead>
                <TableHead>使用场景</TableHead>
                <TableHead className="text-right">价格</TableHead>
                <TableHead className="w-[80px]">状态</TableHead>
                <TableHead className="w-[120px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {builds.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    暂无数据，点击「新建方案」添加
                  </TableCell>
                </TableRow>
              ) : (
                builds.map((build) => (
                  <TableRow key={build.id}>
                    <TableCell className="font-mono text-muted-foreground">
                      {build.order_index}
                    </TableCell>
                    <TableCell>
                      {build.cover_image ? (
                        <img
                          src={build.cover_image}
                          alt={build.title}
                          className="w-16 h-10 object-cover rounded"
                        />
                      ) : (
                        <div className="w-16 h-10 bg-muted rounded flex items-center justify-center">
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{build.title}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-muted-foreground max-w-[200px] truncate">
                        {build.subtitle || '-'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatPriceUSD(build.price)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={build.is_active ? 'default' : 'secondary'}>
                        {build.is_active ? '上架' : '下架'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(build)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setDeletingBuild(build)
                            setDeleteDialogOpen(true)
                          }}
                        >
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

      {/* 新建/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBuild ? '编辑方案' : '新建方案'}</DialogTitle>
            <DialogDescription>
              填写装机方案信息，所有配置将展示给用户
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* 基本信息 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">方案名称 *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="例如：入门级配置"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">价格 *</Label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  step={0.01}
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subtitle">使用场景</Label>
              <Input
                id="subtitle"
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                placeholder="例如：办公、学习、轻度娱乐"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">详细描述</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="方案的详细说明..."
                rows={3}
              />
            </div>

            {/* 封面图片 */}
            <div className="space-y-2">
              <Label>封面图片</Label>
              <div className="flex gap-2">
                <Input
                  value={formData.cover_image}
                  onChange={(e) => setFormData({ ...formData, cover_image: e.target.value })}
                  placeholder="图片URL"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading}
                  onClick={() => document.getElementById('image-upload')?.click()}
                >
                  {uploading ? '上传中...' : '上传'}
                </Button>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleImageUpload(file)
                  }}
                />
              </div>
              {formData.cover_image && (
                <img
                  src={formData.cover_image}
                  alt="预览"
                  className="w-32 h-20 object-cover rounded border"
                />
              )}
            </div>

            {/* 排序和状态 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="order_index">排序索引</Label>
                <Input
                  id="order_index"
                  type="number"
                  min={0}
                  value={formData.order_index}
                  onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground">数字越小越靠前</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="is_active">状态</Label>
                <Select
                  value={formData.is_active ? 'true' : 'false'}
                  onValueChange={(value) => setFormData({ ...formData, is_active: value === 'true' })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">上架</SelectItem>
                    <SelectItem value="false">下架</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 配置清单 */}
            <div className="border-t pt-4 mt-2">
              <h4 className="font-medium mb-4">配置清单</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="spec-cpu">CPU</Label>
                  <Input
                    id="spec-cpu"
                    value={formData.spec.cpu}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, cpu: e.target.value }
                    })}
                    placeholder="Intel Core i5-13400F"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spec-gpu">显卡</Label>
                  <Input
                    id="spec-gpu"
                    value={formData.spec.gpu}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, gpu: e.target.value }
                    })}
                    placeholder="RTX 4060"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spec-motherboard">主板</Label>
                  <Input
                    id="spec-motherboard"
                    value={formData.spec.motherboard}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, motherboard: e.target.value }
                    })}
                    placeholder="B760M"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spec-memory">内存</Label>
                  <Input
                    id="spec-memory"
                    value={formData.spec.memory}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, memory: e.target.value }
                    })}
                    placeholder="16GB DDR5"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spec-storage">存储</Label>
                  <Input
                    id="spec-storage"
                    value={formData.spec.storage}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, storage: e.target.value }
                    })}
                    placeholder="1TB NVMe SSD"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spec-psu">电源</Label>
                  <Input
                    id="spec-psu"
                    value={formData.spec.psu}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, psu: e.target.value }
                    })}
                    placeholder="650W GOLD"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spec-cooler">散热器</Label>
                  <Input
                    id="spec-cooler"
                    value={formData.spec.cooler}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, cooler: e.target.value }
                    })}
                    placeholder="塔式散热器"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spec-case">机箱</Label>
                  <Input
                    id="spec-case"
                    value={formData.spec.case}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, case: e.target.value }
                    })}
                    placeholder="ATX 机箱"
                  />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="spec-case_fans">机箱风扇</Label>
                  <Input
                    id="spec-case_fans"
                    value={formData.spec.case_fans}
                    onChange={(e) => setFormData({
                      ...formData,
                      spec: { ...formData.spec, case_fans: e.target.value }
                    })}
                    placeholder="3 个 RGB 风扇"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                留空的项目不会显示在前台
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除「{deletingBuild?.title}」吗？删除后将设置为下架状态。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
