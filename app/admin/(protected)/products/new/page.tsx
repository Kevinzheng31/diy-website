'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import ImageUpload from '@/components/admin/ImageUpload'

// ==========================================
// 类型定义
// ==========================================

interface SpecsSchemaProperty {
  type: 'string' | 'number' | 'boolean';
  enum?: (string | number)[];
  enumLabels?: Record<string, string>;
  min?: number;
  max?: number;
  label?: string;
  optional?: boolean;
}

interface SpecsSchema {
  required?: string[];
  properties?: Record<string, SpecsSchemaProperty>;
}

interface ProductType {
  id: string;
  code: string;
  name: string;
  domain: string;
  specs_schema: SpecsSchema;
  sort_order: number;
  is_active: boolean;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  domain: string;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
}

// Domain 配置
const DOMAINS = [
  { value: 'parts', label: '电脑配件', description: 'CPU、显卡、内存、存储等' },
  { value: 'builds', label: '整机配置', description: '入门、主流、高端、旗舰整机' },
  { value: 'peripherals', label: '外设设备', description: '鼠标、键盘、显示器等' },
] as const;

type DomainValue = typeof DOMAINS[number]['value'];

// ==========================================
// 主组件
// ==========================================

export default function NewProductPage() {
  const router = useRouter()
  
  // 步骤状态
  const [currentStep, setCurrentStep] = useState(1)
  
  // 数据状态
  const [selectedDomain, setSelectedDomain] = useState<DomainValue | ''>('')
  const [selectedTypeCode, setSelectedTypeCode] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  
  // 加载的数据
  const [productTypes, setProductTypes] = useState<ProductType[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [currentTypeSchema, setCurrentTypeSchema] = useState<SpecsSchema | null>(null)
  
  // 表单数据
  const [formData, setFormData] = useState({
    name: '',
    subtitle: '',
    description: '',
    brand: '',
    price_current: '',
    price_original: '',
    stock: '0',
    status: 'draft' as 'draft' | 'active',
  })
  const [specsData, setSpecsData] = useState<Record<string, unknown>>({})
  const [images, setImages] = useState<Array<{ url: string; alt: string; sort_order: number }>>([])
  
  // UI 状态
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [typesLoading, setTypesLoading] = useState(false)
  const [categoriesLoading, setCategoriesLoading] = useState(false)

  // ==========================================
  // 数据加载
  // ==========================================

  // 获取 auth token
  const getAuthToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token || ''
  }, [])

  // 加载商品类型
  const loadProductTypes = useCallback(async (domain: string) => {
    if (!domain) return
    
    setTypesLoading(true)
    try {
      const token = await getAuthToken()
      const response = await fetch(`/api/admin/product-types?domain=${domain}&active_only=true`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const result = await response.json()
      
      if (result.ok && result.data) {
        setProductTypes(result.data)
      } else {
        console.error('加载商品类型失败:', result.error)
        setProductTypes([])
      }
    } catch (error) {
      console.error('加载商品类型异常:', error)
      setProductTypes([])
    } finally {
      setTypesLoading(false)
    }
  }, [getAuthToken])

  // 加载分类
  const loadCategories = useCallback(async (domain: string) => {
    if (!domain) return
    
    setCategoriesLoading(true)
    try {
      const token = await getAuthToken()
      const response = await fetch(`/api/admin/categories?domain=${domain}&active_only=true&flat=true`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const result = await response.json()
      
      if (result.ok && result.data) {
        setCategories(result.data)
      } else {
        console.error('加载分类失败:', result.error)
        setCategories([])
      }
    } catch (error) {
      console.error('加载分类异常:', error)
      setCategories([])
    } finally {
      setCategoriesLoading(false)
    }
  }, [getAuthToken])

  // 当 domain 改变时加载类型和分类
  useEffect(() => {
    if (selectedDomain) {
      loadProductTypes(selectedDomain)
      loadCategories(selectedDomain)
    } else {
      setProductTypes([])
      setCategories([])
    }
  }, [selectedDomain, loadProductTypes, loadCategories])

  // 当选择类型时加载 schema
  useEffect(() => {
    if (selectedTypeCode) {
      const selectedType = productTypes.find(t => t.code === selectedTypeCode)
      if (selectedType) {
        setCurrentTypeSchema(selectedType.specs_schema)
        // 初始化 specs 数据
        const initialSpecs: Record<string, unknown> = {}
        if (selectedType.specs_schema.properties) {
          for (const key of Object.keys(selectedType.specs_schema.properties)) {
            initialSpecs[key] = undefined
          }
        }
        setSpecsData(initialSpecs)
      }
    } else {
      setCurrentTypeSchema(null)
      setSpecsData({})
    }
  }, [selectedTypeCode, productTypes])

  // ==========================================
  // 表单处理
  // ==========================================

  const handleDomainSelect = (domain: DomainValue) => {
    setSelectedDomain(domain)
    setSelectedTypeCode('')
    setSelectedCategoryId('')
    setCurrentTypeSchema(null)
    setSpecsData({})
    setCurrentStep(2)
  }

  const handleTypeSelect = (typeCode: string) => {
    setSelectedTypeCode(typeCode)
    setCurrentStep(3)
  }

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategoryId(categoryId)
    setCurrentStep(4)
  }

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // 清除该字段的错误
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const handleSpecChange = (field: string, value: unknown) => {
    setSpecsData(prev => ({ ...prev, [field]: value }))
    // 清除该字段的错误
    if (errors[`specs.${field}`]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[`specs.${field}`]
        return newErrors
      })
    }
  }

  const handleImageUpload = (url: string) => {
    setImages([{ url, alt: formData.name || '商品图片', sort_order: 0 }])
    if (errors['images']) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors['images']
        return newErrors
      })
    }
  }

  // ==========================================
  // 前端校验
  // ==========================================

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // 基础字段校验
    if (!formData.name.trim()) {
      newErrors['name'] = '商品名称不能为空'
    }

    if (!formData.price_current.trim()) {
      newErrors['price_current'] = '当前价格不能为空'
    } else {
      const price = parseFloat(formData.price_current)
      if (isNaN(price) || price <= 0) {
        newErrors['price_current'] = '当前价格必须大于 0'
      }
    }

    // 上架状态需要图片
    if (formData.status === 'active' && images.length === 0) {
      newErrors['images'] = '上架商品必须至少有 1 张图片'
    }

    // Specs 校验
    if (currentTypeSchema && currentTypeSchema.properties) {
      const required = currentTypeSchema.required || []
      
      for (const field of required) {
        const value = specsData[field]
        if (value === undefined || value === null || value === '') {
          const prop = currentTypeSchema.properties[field]
          newErrors[`specs.${field}`] = `${prop?.label || field} 是必填项`
        }
      }

      for (const [field, value] of Object.entries(specsData)) {
        if (value === undefined || value === null || value === '') continue
        
        const prop = currentTypeSchema.properties[field]
        if (!prop) continue

        if (prop.type === 'number') {
          const numValue = typeof value === 'string' ? parseFloat(value) : value as number
          if (isNaN(numValue)) {
            newErrors[`specs.${field}`] = `${prop.label || field} 必须是数字`
          } else {
            if (prop.min !== undefined && numValue < prop.min) {
              newErrors[`specs.${field}`] = `${prop.label || field} 不能小于 ${prop.min}`
            }
            if (prop.max !== undefined && numValue > prop.max) {
              newErrors[`specs.${field}`] = `${prop.label || field} 不能大于 ${prop.max}`
            }
          }
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ==========================================
  // 提交
  // ==========================================

  const handleSubmit = async () => {
    // 前端校验
    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    setSubmitError(null)

    try {
      const token = await getAuthToken()
      
      // 处理 specs 数据类型
      const processedSpecs: Record<string, unknown> = {}
      if (currentTypeSchema?.properties) {
        for (const [key, value] of Object.entries(specsData)) {
          if (value === undefined || value === '' || value === null) continue
          
          const prop = currentTypeSchema.properties[key]
          if (prop?.type === 'number') {
            processedSpecs[key] = typeof value === 'string' ? parseFloat(value) : value
          } else if (prop?.type === 'boolean') {
            processedSpecs[key] = value === true || value === 'true'
          } else {
            processedSpecs[key] = value
          }
        }
      }

      const requestBody = {
        name: formData.name.trim(),
        subtitle: formData.subtitle.trim() || undefined,
        description: formData.description.trim() || undefined,
        domain: selectedDomain,
        type_code: selectedTypeCode,
        category_id: selectedCategoryId,
        brand: formData.brand.trim() || undefined,
        price_current: parseFloat(formData.price_current),
        price_original: formData.price_original ? parseFloat(formData.price_original) : undefined,
        stock: parseInt(formData.stock) || 0,
        status: formData.status,
        images: images,
        specs: processedSpecs,
      }

      console.log('提交商品数据:', requestBody)

      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      })

      const result = await response.json()

      if (!result.ok) {
        // 处理服务端返回的字段错误
        if (result.error?.fields) {
          setErrors(result.error.fields)
        }
        setSubmitError(result.error?.message || '创建商品失败')
        return
      }

      console.log('商品创建成功:', result.data)
      
      // 成功后跳转到编辑页
      router.push(`/admin/products/edit/${result.data.id}`)
    } catch (error) {
      console.error('提交异常:', error)
      setSubmitError('网络错误，请稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  // ==========================================
  // 渲染辅助函数
  // ==========================================

  const renderSpecsField = (field: string, prop: SpecsSchemaProperty) => {
    const isRequired = currentTypeSchema?.required?.includes(field)
    const error = errors[`specs.${field}`]
    const value = specsData[field]

    const labelText = prop.label || field
    const baseClasses = `w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
      error ? 'border-red-300' : 'border-gray-300'
    }`

    if (prop.type === 'boolean') {
      return (
        <div key={field} className="flex items-center gap-3">
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={value === true}
              onChange={(e) => handleSpecChange(field, e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
          <span className="text-sm font-medium text-gray-700">
            {labelText}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
          </span>
        </div>
      )
    }

    if (prop.type === 'number' && prop.enum) {
      // 数字枚举：下拉选择
      return (
        <div key={field}>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {labelText}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
          </label>
          <select
            value={value as string || ''}
            onChange={(e) => handleSpecChange(field, e.target.value ? parseFloat(e.target.value) : undefined)}
            className={baseClasses}
          >
            <option value="">请选择</option>
            {prop.enum.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>
      )
    }

    if (prop.type === 'number') {
      // 数字输入
      return (
        <div key={field}>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {labelText}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
            {(prop.min !== undefined || prop.max !== undefined) && (
              <span className="text-gray-400 text-xs ml-2">
                ({prop.min !== undefined ? `≥${prop.min}` : ''}{prop.min !== undefined && prop.max !== undefined ? ', ' : ''}{prop.max !== undefined ? `≤${prop.max}` : ''})
              </span>
            )}
          </label>
          <input
            type="number"
            value={value as string || ''}
            onChange={(e) => handleSpecChange(field, e.target.value)}
            min={prop.min}
            max={prop.max}
            className={baseClasses}
            placeholder={`请输入${labelText}`}
          />
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>
      )
    }

    if (prop.enum) {
      // 字符串枚举：下拉选择
      return (
        <div key={field}>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {labelText}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
          </label>
          <select
            value={value as string || ''}
            onChange={(e) => handleSpecChange(field, e.target.value || undefined)}
            className={baseClasses}
          >
            <option value="">请选择</option>
            {prop.enum.map((opt) => (
              <option key={opt} value={opt}>
                {prop.enumLabels?.[opt as string] || opt}
              </option>
            ))}
          </select>
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>
      )
    }

    // 默认文本输入
    return (
      <div key={field}>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {labelText}
          {isRequired && <span className="text-red-500 ml-1">*</span>}
        </label>
        <input
          type="text"
          value={value as string || ''}
          onChange={(e) => handleSpecChange(field, e.target.value || undefined)}
          className={baseClasses}
          placeholder={`请输入${labelText}`}
        />
        {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>
    )
  }

  // ==========================================
  // 渲染
  // ==========================================

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="mb-6">
          <Link
            href="/admin/products"
            className="text-blue-600 hover:text-blue-800 font-medium mb-4 inline-flex items-center gap-1 transition-colors"
          >
            <span>←</span>
            <span>返回商品列表</span>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">添加商品</h1>
          <p className="text-gray-500 mt-1">请按步骤填写商品信息</p>
        </div>

        {/* 步骤指示器 */}
        <div className="mb-8">
          <div className="flex items-center">
            {[
              { num: 1, title: '选择产品域' },
              { num: 2, title: '选择类型' },
              { num: 3, title: '选择分类' },
              { num: 4, title: '填写信息' },
            ].map((step, index) => (
              <div key={step.num} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold ${
                  currentStep >= step.num
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  {currentStep > step.num ? '✓' : step.num}
                </div>
                <span className={`ml-2 font-medium ${
                  currentStep >= step.num ? 'text-blue-600' : 'text-gray-400'
                }`}>
                  {step.title}
                </span>
                {index < 3 && (
                  <div className={`w-16 h-1 mx-4 ${
                    currentStep > step.num ? 'bg-blue-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 步骤内容 */}
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8">
          {/* Step 1: 选择 Domain */}
          {currentStep === 1 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">第一步：选择产品域</h2>
              <p className="text-gray-500 mb-6">请选择商品所属的产品类别</p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {DOMAINS.map((domain) => (
                  <button
                    key={domain.value}
                    onClick={() => handleDomainSelect(domain.value)}
                    className="p-6 border-2 rounded-lg text-left hover:border-blue-500 hover:bg-blue-50 transition-all"
                  >
                    <h3 className="text-lg font-bold text-gray-900">{domain.label}</h3>
                    <p className="text-gray-500 mt-1">{domain.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: 选择 Type */}
          {currentStep === 2 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">第二步：选择商品类型</h2>
              <p className="text-gray-500 mb-6">
                已选产品域：<span className="font-medium text-blue-600">
                  {DOMAINS.find(d => d.value === selectedDomain)?.label}
                </span>
              </p>
              
              {typesLoading ? (
                <div className="text-center py-8 text-gray-500">加载类型中...</div>
              ) : productTypes.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  该产品域下暂无可用类型
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {productTypes.map((type) => (
                    <button
                      key={type.code}
                      onClick={() => handleTypeSelect(type.code)}
                      className="p-4 border-2 rounded-lg text-center hover:border-blue-500 hover:bg-blue-50 transition-all"
                    >
                      <span className="font-medium text-gray-900">{type.name}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-6">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ← 返回上一步
                </button>
              </div>
            </div>
          )}

          {/* Step 3: 选择 Category */}
          {currentStep === 3 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">第三步：选择分类</h2>
              <p className="text-gray-500 mb-6">
                已选类型：<span className="font-medium text-blue-600">
                  {productTypes.find(t => t.code === selectedTypeCode)?.name}
                </span>
              </p>
              
              {categoriesLoading ? (
                <div className="text-center py-8 text-gray-500">加载分类中...</div>
              ) : categories.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  该产品域下暂无可用分类
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat.id)}
                      className="p-4 border-2 rounded-lg text-center hover:border-blue-500 hover:bg-blue-50 transition-all"
                    >
                      <span className="font-medium text-gray-900">{cat.name}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-6">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ← 返回上一步
                </button>
              </div>
            </div>
          )}

          {/* Step 4: 填写信息 */}
          {currentStep === 4 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">第四步：填写商品信息</h2>
              <p className="text-gray-500 mb-6">
                类型: <span className="font-medium text-blue-600">{productTypes.find(t => t.code === selectedTypeCode)?.name}</span>
                {' | '}
                分类: <span className="font-medium text-blue-600">{categories.find(c => c.id === selectedCategoryId)?.name}</span>
              </p>

              {/* 错误提示 */}
              {submitError && (
                <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-600">{submitError}</p>
                </div>
              )}

              <div className="space-y-8">
                {/* 基础信息 */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b">基础信息</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 商品名称 */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        商品名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => handleFormChange('name', e.target.value)}
                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors['name'] ? 'border-red-300' : 'border-gray-300'
                        }`}
                        placeholder="请输入商品名称"
                      />
                      {errors['name'] && <p className="mt-1 text-sm text-red-600">{errors['name']}</p>}
                    </div>

                    {/* 副标题 */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        副标题
                      </label>
                      <input
                        type="text"
                        value={formData.subtitle}
                        onChange={(e) => handleFormChange('subtitle', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="商品副标题（可选）"
                      />
                    </div>

                    {/* 品牌 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">品牌</label>
                      <input
                        type="text"
                        value={formData.brand}
                        onChange={(e) => handleFormChange('brand', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="品牌名称（可选）"
                      />
                    </div>

                    {/* 当前价格 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        当前价格 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.price_current}
                        onChange={(e) => handleFormChange('price_current', e.target.value)}
                        min="0.01"
                        step="0.01"
                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors['price_current'] ? 'border-red-300' : 'border-gray-300'
                        }`}
                        placeholder="0.00"
                      />
                      {errors['price_current'] && <p className="mt-1 text-sm text-red-600">{errors['price_current']}</p>}
                    </div>

                    {/* 原价 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">原价</label>
                      <input
                        type="number"
                        value={formData.price_original}
                        onChange={(e) => handleFormChange('price_original', e.target.value)}
                        min="0"
                        step="0.01"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00（可选）"
                      />
                    </div>

                    {/* 库存 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">库存</label>
                      <input
                        type="number"
                        value={formData.stock}
                        onChange={(e) => handleFormChange('stock', e.target.value)}
                        min="0"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="0"
                      />
                    </div>

                    {/* 状态 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
                      <select
                        value={formData.status}
                        onChange={(e) => handleFormChange('status', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="draft">草稿</option>
                        <option value="active">上架</option>
                      </select>
                    </div>

                    {/* 描述 */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">商品描述</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => handleFormChange('description', e.target.value)}
                        rows={4}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="商品描述（可选）"
                      />
                    </div>
                  </div>
                </div>

                {/* 商品图片 */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b">
                    商品图片
                    {formData.status === 'active' && <span className="text-red-500 ml-1">*</span>}
                  </h3>
                  <ImageUpload
                    value={images[0]?.url || ''}
                    onChange={handleImageUpload}
                    bucket="product-images"
                    error={errors['images']}
                    required={formData.status === 'active'}
                  />
                </div>

                {/* 规格参数 */}
                {currentTypeSchema && currentTypeSchema.properties && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b">
                      规格参数
                      <span className="text-sm font-normal text-gray-500 ml-2">
                        （标 <span className="text-red-500">*</span> 为必填项）
                      </span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Object.entries(currentTypeSchema.properties).map(([field, prop]) =>
                        renderSpecsField(field, prop)
                      )}
                    </div>
                  </div>
                )}

                {/* 提交按钮 */}
                <div className="flex gap-4 pt-6 border-t">
                  <button
                    onClick={() => setCurrentStep(3)}
                    className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                  >
                    ← 返回上一步
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className={`px-8 py-3 rounded-lg font-bold transition-colors ${
                      isLoading
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isLoading ? '创建中...' : '创建商品'}
                  </button>
                  <Link
                    href="/admin/products"
                    className="px-6 py-3 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  >
                    取消
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
