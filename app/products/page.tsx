'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import ProductCard from '@/components/ProductCard'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { transformProduct, NormalizedProduct } from '@/types/product'
import type { Category, ProductDomain } from '@/types/category'
import { getCategoriesForNavigation, type NavCategoryGroup } from '@/lib/data/categories'
import { withLanguageQuery } from '@/utils/i18n/common'
import { PRODUCT_DOMAINS } from '@/types/category'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { X, Filter, Loader2, Briefcase, Coins, Gamepad2, Palette, Info, Cpu, Monitor, Keyboard, type LucideIcon } from 'lucide-react'

/**
 * 场景推荐配置（核心约定）
 * 
 * 使用场景与配置级别一一对应，不允许混用：
 * - office   → entry-build（入门级整机配置）
 * - value    → mid-build（主流级整机配置）
 * - gaming   → high-build（高端整机配置）
 * - creator  → ultimate-build（旗舰级整机配置）
 */
interface ScenarioConfig {
  title: string           // 页面标题
  subtitle: string        // 副标题（说明配置级别）
  buildCategory: string   // 对应的整机配置分类 slug
  buildLevel: string      // 配置级别名称
  icon: LucideIcon        // 场景图标
  description: string     // 场景说明
}

const SCENARIO_MAP: Record<string, ScenarioConfig> = {
  office: {
    title: '办公 / 学习推荐配置',
    subtitle: '已为你筛选【入门级整机配置】',
    buildCategory: 'entry-build',
    buildLevel: '入门级配置',
    icon: Briefcase,
    description: '日常办公、文档处理、在线学习',
  },
  value: {
    title: '性价比首选推荐配置',
    subtitle: '已为你筛选【主流级整机配置】',
    buildCategory: 'mid-build',
    buildLevel: '主流级配置',
    icon: Coins,
    description: '预算有限，追求最优配置',
  },
  gaming: {
    title: '游戏 / 电竞推荐配置',
    subtitle: '已为你筛选【高端级整机配置】',
    buildCategory: 'high-build',
    buildLevel: '高端级配置',
    icon: Gamepad2,
    description: '流畅游戏体验，高帧率竞技',
  },
  creator: {
    title: '设计 / 创作推荐配置',
    subtitle: '已为你筛选【旗舰级整机配置】',
    buildCategory: 'ultimate-build',
    buildLevel: '旗舰级配置',
    icon: Palette,
    description: '视频剪辑、3D 建模、图像处理',
  },
}

// 推荐页默认展示数量
const SCENARIO_MAX_ITEMS = 12

/**
 * 产品筛选参数类型
 */
interface ProductFilterParams {
  domain: ProductDomain | ''  // 产品域筛选
  categories: string[]  // 分类 slug 数组
  minPrice: string
  maxPrice: string
  scenario: string      // 场景推荐参数
  sort: string          // 排序参数（如 'new' 表示新品上市）
}

interface HomeRecommendBuildItem {
  id: string
  title?: string
  subtitle?: string | null
  cover_image?: string | null
  price?: number | null
  price_current?: number | null
  price_original?: number | null
  is_active?: boolean | null
  updated_at?: string | null
  spec?: Record<string, unknown> | null
}

/**
 * 从 URL 参数解析筛选条件
 */
function parseFilterParams(searchParams: URLSearchParams): ProductFilterParams {
  const categoryParam = searchParams.get('category') || ''
  const categories = categoryParam
    ? categoryParam.split(',').map(s => s.trim()).filter(Boolean)
    : []
  
  const domainParam = searchParams.get('domain') || ''
  const domain = ['part', 'build', 'peripheral'].includes(domainParam) 
    ? domainParam as ProductDomain 
    : ''
  
  return {
    domain,
    categories,
    minPrice: searchParams.get('min_price') || '',
    maxPrice: searchParams.get('max_price') || '',
    scenario: searchParams.get('scenario') || '',
    sort: searchParams.get('sort') || '',
  }
}

/**
 * 构建 API URL
 * 
 * 如果有 scenario 参数，映射到对应的整机配置分类
 * 支持 domain 参数筛选产品域
 * 支持 sort 参数排序
 */
function buildApiUrl(params: ProductFilterParams): string {
  const queryParams = new URLSearchParams()
  
  // 如果有 scenario 参数，优先使用场景映射的分类
  if (params.scenario && SCENARIO_MAP[params.scenario]) {
    const scenarioConfig = SCENARIO_MAP[params.scenario]
    queryParams.set('category', scenarioConfig.buildCategory)
  } else if (params.categories.length > 0) {
    queryParams.set('category', params.categories.join(','))
  }
  
  // 添加 domain 筛选
  if (params.domain) {
    queryParams.set('domain', params.domain)
  }
  
  if (params.minPrice) {
    queryParams.set('min_price', params.minPrice)
  }
  if (params.maxPrice) {
    queryParams.set('max_price', params.maxPrice)
  }
  
  // 添加 sort 参数
  if (params.sort) {
    queryParams.set('sort', params.sort)
  }
  
  const queryString = queryParams.toString()
  return queryString ? `/api/products?${queryString}` : '/api/products'
}

function shouldUseBuildDataSource(params: ProductFilterParams): boolean {
  if (params.domain === 'part' || params.domain === 'peripheral') {
    return false
  }

  if (params.scenario && SCENARIO_MAP[params.scenario]) {
    return true
  }

  if (params.domain === 'build') {
    return true
  }

  if (params.categories.length === 0) {
    return false
  }

  const hasBuildCategory = params.categories.some(isBuildCategory)
  const hasNonBuildCategory = params.categories.some((slug) => !isBuildCategory(slug))
  return hasBuildCategory && !hasNonBuildCategory
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function mapBuildToProduct(item: HomeRecommendBuildItem): NormalizedProduct {
  const spec = item.spec && typeof item.spec === 'object' && !Array.isArray(item.spec)
    ? (item.spec as Record<string, unknown>)
    : {}

  const title = typeof item.title === 'string' && item.title.trim() ? item.title.trim() : '未命名整机方案'
  const categoryName = typeof spec._category_name === 'string' && spec._category_name.trim()
    ? spec._category_name.trim()
    : (typeof spec._category_slug === 'string' && spec._category_slug.trim() ? spec._category_slug.trim() : '整机配置')

  const currentPrice =
    toFiniteNumber(item.price_current) ??
    toFiniteNumber(spec._price_current) ??
    toFiniteNumber(item.price) ??
    0

  const originalPrice =
    toFiniteNumber(item.price_original) ??
    toFiniteNumber(spec._price_original) ??
    currentPrice

  const isActive = item.is_active !== false

  return {
    id: item.id,
    name: title,
    subtitle: typeof item.subtitle === 'string' ? item.subtitle : '',
    brand: '整机方案',
    category: categoryName,
    categorySlug: typeof spec._category_slug === 'string' ? spec._category_slug : '',
    productDomain: 'build',
    image: typeof item.cover_image === 'string' && item.cover_image.trim() ? item.cover_image : '/images/placeholder.png',
    images: typeof item.cover_image === 'string' && item.cover_image.trim()
      ? [item.cover_image]
      : ['/images/placeholder.png'],
    originalPrice,
    currentPrice,
    stock: isActive ? 1 : 0,
    status: isActive ? 'ON_SALE' : 'OFF_SALE',
    derived_status: isActive ? 'ON_SALE' : 'OFF_SALE',
    badge: undefined,
    isDeal: originalPrice > currentPrice && originalPrice > 0,
    description: typeof item.subtitle === 'string' ? item.subtitle : '',
    features: [],
    specs: {},
    relatedProducts: [],
  }
}

/**
 * 构建页面 URL
 */
function buildPageUrl(params: ProductFilterParams): string {
  const queryParams = new URLSearchParams()
  
  // 添加 domain 筛选
  if (params.domain) {
    queryParams.set('domain', params.domain)
  }
  
  if (params.categories.length > 0) {
    queryParams.set('category', params.categories.join(','))
  }
  if (params.minPrice) {
    queryParams.set('min_price', params.minPrice)
  }
  if (params.maxPrice) {
    queryParams.set('max_price', params.maxPrice)
  }
  
  // 添加 sort 参数
  if (params.sort) {
    queryParams.set('sort', params.sort)
  }
  
  const queryString = queryParams.toString()
  return queryString ? `/products?${queryString}` : '/products'
}

/**
 * 判断分类是否为整机配置类
 * 规则：slug 以 `-build` 结尾 → 整机配置类
 */
function isBuildCategory(slug: string): boolean {
  return slug.endsWith('-build')
}

/** 侧栏用：与 Header 共用 getCategoriesForNavigation，此处为 part/build/peripheral 的 children 列表 */
interface GroupedCategories {
  part: { id: string; slug: string; name: string }[]
  build: { id: string; slug: string; name: string }[]
  peripheral: { id: string; slug: string; name: string }[]
}

// 产品域配置（包含图标）
const DOMAIN_CONFIG: Record<ProductDomain, { label: string; icon: LucideIcon }> = {
  part: { label: '电脑配件', icon: Cpu },
  build: { label: '整机配置', icon: Monitor },
  peripheral: { label: '外设设备', icon: Keyboard },
}

function ProductsContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { language } = useI18n()
  
  const [products, setProducts] = useState<NormalizedProduct[]>([])
  const [navGroups, setNavGroups] = useState<NavCategoryGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // 价格输入状态（本地）
  const [localMinPrice, setLocalMinPrice] = useState('')
  const [localMaxPrice, setLocalMaxPrice] = useState('')
  
  // 从 URL 解析当前筛选条件
  const currentParams = parseFilterParams(searchParams)
  
  // 初始化价格输入框
  useEffect(() => {
    setLocalMinPrice(currentParams.minPrice)
    setLocalMaxPrice(currentParams.maxPrice)
  }, [currentParams.minPrice, currentParams.maxPrice])

  // 与 Header 共用同一数据源，禁止独自请求分类
  useEffect(() => {
    let cancelled = false
    setCategoriesLoading(true)
    getCategoriesForNavigation()
      .then((data) => { if (!cancelled) setNavGroups(data) })
      .catch((err) => console.error('获取分类失败:', err))
      .finally(() => { if (!cancelled) setCategoriesLoading(false) })
    return () => { cancelled = true }
  }, [])

  // 从 API 获取产品数据（带筛选条件）
  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true)
        setError(null)

        if (shouldUseBuildDataSource(currentParams)) {
          const response = await fetch(withLanguageQuery('/api/home/recommend-builds', language), { cache: 'no-store' })
          const result = await response.json()

          if (result.error) {
            throw new Error(result.error.message || result.error || '获取整机方案数据失败')
          }

          const rawItems: HomeRecommendBuildItem[] = Array.isArray(result.data) ? result.data : []
          const activeItems = rawItems.filter((item) => item.is_active !== false)

          const selectedBuildCategories = currentParams.scenario && SCENARIO_MAP[currentParams.scenario]
            ? [SCENARIO_MAP[currentParams.scenario].buildCategory]
            : currentParams.categories.filter(isBuildCategory)

          const categoryFilteredItems = selectedBuildCategories.length === 0
            ? activeItems
            : activeItems.filter((item) => {
              const spec = item.spec && typeof item.spec === 'object' && !Array.isArray(item.spec)
                ? (item.spec as Record<string, unknown>)
                : {}
              const categorySlug = typeof spec._category_slug === 'string' ? spec._category_slug : ''
              return selectedBuildCategories.includes(categorySlug)
            })

          const minPrice = currentParams.minPrice ? Number(currentParams.minPrice) : null
          const maxPrice = currentParams.maxPrice ? Number(currentParams.maxPrice) : null
          const priceFilteredItems = categoryFilteredItems.filter((item) => {
            const spec = item.spec && typeof item.spec === 'object' && !Array.isArray(item.spec)
              ? (item.spec as Record<string, unknown>)
              : {}

            const currentPrice =
              toFiniteNumber(item.price_current) ??
              toFiniteNumber(spec._price_current) ??
              toFiniteNumber(item.price) ??
              0

            if (minPrice !== null && Number.isFinite(minPrice) && currentPrice < minPrice) return false
            if (maxPrice !== null && Number.isFinite(maxPrice) && currentPrice > maxPrice) return false
            return true
          })

          setProducts(priceFilteredItems.map(mapBuildToProduct))
          return
        }

        const apiUrl = withLanguageQuery(buildApiUrl(currentParams), language)
        console.log('[Products] 请求 API:', apiUrl)

        const response = await fetch(apiUrl, { cache: 'no-store' })
        const result = await response.json()

        if (result.error) {
          throw new Error(result.error.message || '获取产品数据失败')
        }

        if (result.data && Array.isArray(result.data)) {
          const transformedProducts = result.data.map(transformProduct)
          setProducts(transformedProducts)
        } else {
          setProducts([])
        }
      } catch (err: unknown) {
        const error = err as Error
        console.error('获取产品数据失败:', error)
        setError(error.message || '获取产品数据失败，请稍后重试')
        setProducts([])
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [searchParams, language]) // 依赖 searchParams，URL 变化时重新请求

  // 处理分类筛选
  const handleCategoryToggle = useCallback((slug: string) => {
    const newCategories = currentParams.categories.includes(slug)
      ? currentParams.categories.filter(c => c !== slug)
      : [...currentParams.categories, slug]
    
    const newParams: ProductFilterParams = {
      ...currentParams,
      categories: newCategories,
    }
    
    router.push(buildPageUrl(newParams))
  }, [currentParams, router])

  // 应用价格筛选
  const applyPriceFilter = useCallback(() => {
    const newParams: ProductFilterParams = {
      ...currentParams,
      minPrice: localMinPrice,
      maxPrice: localMaxPrice,
    }
    
    router.push(buildPageUrl(newParams))
  }, [currentParams, localMinPrice, localMaxPrice, router])

  // 清除所有筛选
  const clearAllFilters = useCallback(() => {
    setLocalMinPrice('')
    setLocalMaxPrice('')
    router.push('/products')
  }, [router])

  // 清除单个分类
  const removeCategoryFilter = useCallback((slug: string) => {
    const newCategories = currentParams.categories.filter(c => c !== slug)
    const newParams: ProductFilterParams = {
      ...currentParams,
      categories: newCategories,
    }
    router.push(buildPageUrl(newParams))
  }, [currentParams, router])

  // 清除价格筛选
  const clearPriceFilter = useCallback(() => {
    setLocalMinPrice('')
    setLocalMaxPrice('')
    const newParams: ProductFilterParams = {
      ...currentParams,
      minPrice: '',
      maxPrice: '',
    }
    router.push(buildPageUrl(newParams))
  }, [currentParams, router])

  // 判断是否有活跃筛选
  const hasActiveFilters = Boolean(
    currentParams.domain ||
    currentParams.categories.length > 0 ||
    currentParams.minPrice ||
    currentParams.maxPrice
  )

  const getCategoryName = (slug: string): string => {
    for (const g of navGroups) {
      const ch = g.children.find((c) => c.slug === slug)
      if (ch) return ch.label
    }
    return slug
  }

  const toSidebarItem = (ch: { slug: string; label: string }) => ({
    id: ch.slug,
    slug: ch.slug,
    name: ch.label,
  })
  const partGroup = navGroups.find((g) => g.domainParam === 'part')
  const buildGroup = navGroups.find((g) => g.domainParam === 'build')
  const peripheralGroup = navGroups.find((g) => g.domainParam === 'peripheral')
  const groupedCategories: GroupedCategories = {
    part: (partGroup?.children ?? []).map(toSidebarItem),
    build: (buildGroup?.children ?? []).map(toSidebarItem),
    peripheral: (peripheralGroup?.children ?? []).map(toSidebarItem),
  }

  // 处理产品域切换
  const handleDomainChange = useCallback((domain: ProductDomain | '') => {
    const newParams: ProductFilterParams = {
      ...currentParams,
      domain,
      categories: [], // 切换域时清除分类筛选
    }
    router.push(buildPageUrl(newParams))
  }, [currentParams, router])

  // 清除域筛选
  const clearDomainFilter = useCallback(() => {
    const newParams: ProductFilterParams = {
      ...currentParams,
      domain: '',
    }
    router.push(buildPageUrl(newParams))
  }, [currentParams, router])

  // 判断是否为场景推荐模式
  const isScenarioMode = currentParams.scenario && SCENARIO_MAP[currentParams.scenario]
  const scenarioConfig = isScenarioMode ? SCENARIO_MAP[currentParams.scenario] : null
  const ScenarioIcon = scenarioConfig?.icon

  // 判断是否为新品上市模式
  const isNewProductsMode = currentParams.sort === 'new'

  // 限制场景推荐模式下的展示数量
  const displayProducts = isScenarioMode 
    ? products.slice(0, SCENARIO_MAX_ITEMS)
    : products
  const usingBuildDataSource = shouldUseBuildDataSource(currentParams)

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* 页面标题 - 根据 scenario 或 sort 动态变化 */}
        <div className="mb-8">
          {isScenarioMode && scenarioConfig ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight">{scenarioConfig.title}</h1>
              <p className="mt-2 text-primary font-medium">
                {scenarioConfig.subtitle}
              </p>
            </>
          ) : isNewProductsMode ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight">新品上市</h1>
              <p className="mt-2 text-muted-foreground">
                最新上架的产品
              </p>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold tracking-tight">所有产品</h1>
              <p className="mt-2 text-muted-foreground">
                浏览我们精选的电脑硬件和配件
              </p>
            </>
          )}
        </div>

        {/* 场景推荐说明提示卡（仅在场景模式下显示，不可交互） */}
        {isScenarioMode && scenarioConfig && ScenarioIcon && (
          <Card className="mb-6 border-primary/20 bg-primary/5">
            <CardContent className="py-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <ScenarioIcon className="h-5 w-5 text-primary" strokeWidth={1.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-foreground">使用场景：</span>
                    <Badge variant="secondary" className="font-normal">
                      {scenarioConfig.description}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">配置级别：</span>
                    <Badge variant="outline" className="font-normal text-primary border-primary/30">
                      {scenarioConfig.buildLevel}
                    </Badge>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                  <Info className="h-3.5 w-3.5" />
                  <span>精选推荐</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 主体区域：左侧 Sidebar + 右侧 Main Content */}
        <div className="flex gap-8">
          {/* 左侧 Sidebar - 筛选区域（场景模式下隐藏） */}
          <aside className={`hidden w-[260px] flex-shrink-0 ${isScenarioMode ? '' : 'lg:block'}`}>
            <Card className="sticky top-20">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">筛选条件</CardTitle>
                  {hasActiveFilters && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={clearAllFilters}
                      className="h-8 text-xs"
                    >
                      清除全部
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <ScrollArea className="h-[calc(100vh-16rem)]">
                  <div className="space-y-6 pr-4">
                    {/* 0️⃣ 产品域筛选 */}
                    <div>
                      <h3 className="font-semibold mb-3 text-sm">产品类型</h3>
                      <div className="space-y-1">
                        {(['part', 'build', 'peripheral'] as ProductDomain[]).map((domain) => {
                          const config = DOMAIN_CONFIG[domain]
                          const Icon = config.icon
                          const isActive = currentParams.domain === domain
                          return (
                            <button
                              key={domain}
                              onClick={() => handleDomainChange(isActive ? '' : domain)}
                              className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                                isActive 
                                  ? 'bg-primary text-primary-foreground' 
                                  : 'hover:bg-muted'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                              {config.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <Separator />

                    {/* 1️⃣ 电脑配件分类 */}
                    {(!currentParams.domain || currentParams.domain === 'part') && (
                      <div>
                        <h3 className="font-semibold mb-3 text-sm flex items-center gap-2">
                          <Cpu className="h-4 w-4 text-primary" />
                          电脑配件
                        </h3>
                        {categoriesLoading ? (
                          <div className="flex items-center gap-2 text-muted-foreground text-sm">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            加载中...
                          </div>
                        ) : groupedCategories.part.length === 0 ? (
                          <p className="text-sm text-muted-foreground">暂无配件分类</p>
                        ) : (
                          <div className="space-y-2">
                            {groupedCategories.part.map((category) => (
                              <label 
                                key={category.id} 
                                className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                              >
                                <Checkbox 
                                  checked={currentParams.categories.includes(category.slug)}
                                  onCheckedChange={() => handleCategoryToggle(category.slug)}
                                />
                                <span className="text-sm">{category.name}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {(!currentParams.domain || currentParams.domain === 'part') && <Separator />}

                    {/* 2️⃣ 整机配置分类 */}
                    {(!currentParams.domain || currentParams.domain === 'build') && (
                      <div>
                        <h3 className="font-semibold mb-3 text-sm flex items-center gap-2">
                          <Monitor className="h-4 w-4 text-primary" />
                          整机配置
                        </h3>
                        {categoriesLoading ? (
                          <div className="flex items-center gap-2 text-muted-foreground text-sm">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            加载中...
                          </div>
                        ) : groupedCategories.build.length === 0 ? (
                          <p className="text-sm text-muted-foreground">暂无整机配置</p>
                        ) : (
                          <div className="space-y-2">
                            {groupedCategories.build.map((category) => (
                              <label 
                                key={category.id} 
                                className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                              >
                                <Checkbox 
                                  checked={currentParams.categories.includes(category.slug)}
                                  onCheckedChange={() => handleCategoryToggle(category.slug)}
                                />
                                <span className="text-sm">{category.name}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {(!currentParams.domain || currentParams.domain === 'build') && <Separator />}

                    {/* 3️⃣ 外设设备分类 */}
                    {(!currentParams.domain || currentParams.domain === 'peripheral') && (
                      <div>
                        <h3 className="font-semibold mb-3 text-sm flex items-center gap-2">
                          <Keyboard className="h-4 w-4 text-primary" />
                          外设设备
                        </h3>
                        {categoriesLoading ? (
                          <div className="flex items-center gap-2 text-muted-foreground text-sm">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            加载中...
                          </div>
                        ) : groupedCategories.peripheral.length === 0 ? (
                          <p className="text-sm text-muted-foreground">暂无外设分类</p>
                        ) : (
                          <div className="space-y-2">
                            {groupedCategories.peripheral.map((category) => (
                              <label 
                                key={category.id} 
                                className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                              >
                                <Checkbox 
                                  checked={currentParams.categories.includes(category.slug)}
                                  onCheckedChange={() => handleCategoryToggle(category.slug)}
                                />
                                <span className="text-sm">{category.name}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <Separator />

                    {/* 3️⃣ 价格区间筛选 */}
                    <div>
                      <h3 className="font-semibold mb-3 text-sm">价格区间</h3>
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="min-price" className="text-xs text-muted-foreground">
                              最低价
                            </Label>
                            <Input
                              id="min-price"
                              type="number"
                              min="0"
                              placeholder="不限"
                              value={localMinPrice}
                              onChange={(e) => setLocalMinPrice(e.target.value)}
                              className="h-9"
                            />
                          </div>
                          <div>
                            <Label htmlFor="max-price" className="text-xs text-muted-foreground">
                              最高价
                            </Label>
                            <Input
                              id="max-price"
                              type="number"
                              min="0"
                              placeholder="不限"
                              value={localMaxPrice}
                              onChange={(e) => setLocalMaxPrice(e.target.value)}
                              className="h-9"
                            />
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={applyPriceFilter}
                        >
                          应用筛选
                        </Button>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </aside>

          {/* 右侧 Main Content */}
          <main className="flex-1 min-w-0">
            {/* 工具栏 */}
            <Card className="mb-6">
              <CardContent className="py-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground">
                      {isScenarioMode ? (
                        <>为你推荐 <span className="font-semibold text-foreground">{displayProducts.length}</span> 款配置</>
                      ) : (
                        <>共 <span className="font-semibold text-foreground">{products.length}</span> 件商品</>
                      )}
                    </span>
                    {!isScenarioMode && hasActiveFilters && (
                      <Badge variant="secondary" className="hidden sm:inline-flex">
                        已筛选
                      </Badge>
                    )}
                  </div>
                  
                  {/* 移动端筛选按钮（场景模式下隐藏） */}
                  {!isScenarioMode && (
                    <MobileFilterDrawer
                      groupedCategories={groupedCategories}
                      categoriesLoading={categoriesLoading}
                      currentParams={currentParams}
                      localMinPrice={localMinPrice}
                      localMaxPrice={localMaxPrice}
                      onMinPriceChange={setLocalMinPrice}
                      onMaxPriceChange={setLocalMaxPrice}
                      onCategoryToggle={handleCategoryToggle}
                      onDomainChange={handleDomainChange}
                      onApplyPrice={applyPriceFilter}
                      onClearAll={clearAllFilters}
                      hasActiveFilters={hasActiveFilters}
                    />
                  )}
                </div>

                {/* 已应用的筛选标签（场景模式下不显示） */}
                {!isScenarioMode && hasActiveFilters && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {currentParams.domain && (
                      <Badge 
                        variant="default" 
                        className="gap-1 cursor-pointer hover:bg-primary/80"
                        onClick={clearDomainFilter}
                      >
                        {DOMAIN_CONFIG[currentParams.domain].label}
                        <X className="h-3 w-3" />
                      </Badge>
                    )}
                    {currentParams.categories.map(slug => (
                      <Badge 
                        key={slug} 
                        variant="secondary" 
                        className="gap-1 cursor-pointer hover:bg-destructive/10"
                        onClick={() => removeCategoryFilter(slug)}
                      >
                        {getCategoryName(slug)}
                        <X className="h-3 w-3" />
                      </Badge>
                    ))}
                    {(currentParams.minPrice || currentParams.maxPrice) && (
                      <Badge 
                        variant="secondary" 
                        className="gap-1 cursor-pointer hover:bg-destructive/10"
                        onClick={clearPriceFilter}
                      >
                        价格: {currentParams.minPrice || '0'} - {currentParams.maxPrice || '不限'}
                        <X className="h-3 w-3" />
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 加载状态 */}
            {loading && (
              <Card>
                <CardContent className="py-16">
                  <div className="flex flex-col items-center justify-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
                    <p className="text-muted-foreground">正在加载产品数据...</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 错误状态 */}
            {error && !loading && (
              <Card className="border-destructive/50 bg-destructive/5">
                <CardContent className="py-16">
                  <div className="flex flex-col items-center justify-center">
                    <svg
                      className="w-16 h-16 mb-4 text-destructive"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <p className="text-destructive text-lg font-semibold mb-2">加载失败</p>
                    <p className="text-muted-foreground text-sm mb-4">{error}</p>
                    <Button variant="destructive" onClick={() => window.location.reload()}>
                      重新加载
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 产品列表 */}
            {!loading && !error && (
              <>
                {displayProducts.length > 0 ? (
                  <div className={`grid gap-6 ${
                    isScenarioMode 
                      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
                      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                  }`}>
                    {displayProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        id={product.id}
                        name={product.name}
                        image={product.image}
                        originalPrice={product.originalPrice}
                        currentPrice={product.currentPrice}
                        badge={product.badge}
                        link={usingBuildDataSource ? `/builds/${product.id}` : `/products/${product.id}`}
                        stock={product.stock}
                        status={product.status || 'active'}
                        derived_status={product.derived_status}
                      />
                    ))}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="py-16">
                      <div className="flex flex-col items-center justify-center">
                        <svg
                          className="w-16 h-16 mb-4 text-muted-foreground"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                          />
                        </svg>
                        {isScenarioMode ? (
                          <>
                            <p className="text-lg font-medium mb-2">暂无推荐配置</p>
                            <p className="text-muted-foreground text-sm mb-4">该场景下暂时没有可推荐的整机配置</p>
                            <Button variant="outline" onClick={() => router.push('/products')}>
                              查看所有产品
                            </Button>
                          </>
                        ) : (
                          <>
                            <p className="text-lg font-medium mb-2">未找到匹配的产品</p>
                            <p className="text-muted-foreground text-sm mb-4">尝试更换筛选条件</p>
                            <Button variant="outline" onClick={clearAllFilters}>
                              清除筛选条件
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

/**
 * 移动端筛选抽屉
 */
interface MobileFilterDrawerProps {
  groupedCategories: GroupedCategories
  categoriesLoading: boolean
  currentParams: ProductFilterParams
  localMinPrice: string
  localMaxPrice: string
  onMinPriceChange: (value: string) => void
  onMaxPriceChange: (value: string) => void
  onCategoryToggle: (slug: string) => void
  onDomainChange: (domain: ProductDomain | '') => void
  onApplyPrice: () => void
  onClearAll: () => void
  hasActiveFilters: boolean
}

function MobileFilterDrawer({
  groupedCategories,
  categoriesLoading,
  currentParams,
  localMinPrice,
  localMaxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  onCategoryToggle,
  onDomainChange,
  onApplyPrice,
  onClearAll,
  hasActiveFilters,
}: MobileFilterDrawerProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button
        variant="outline"
        className="lg:hidden"
        onClick={() => setIsOpen(true)}
      >
        <Filter className="h-4 w-4 mr-2" />
        筛选
        {hasActiveFilters && (
          <Badge variant="secondary" className="ml-2">
            已筛选
          </Badge>
        )}
      </Button>

      {isOpen && (
        <>
          {/* 遮罩层 */}
          <div
            className="lg:hidden fixed inset-0 bg-black/50 z-40"
            onClick={() => setIsOpen(false)}
          />
          {/* 筛选面板 */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-background rounded-t-xl shadow-xl z-50 max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-background border-b px-4 py-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold">筛选条件</h3>
              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={onClearAll}>
                    清除全部
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <div className="p-4 space-y-6">
              {/* 产品域筛选 */}
              <div>
                <h3 className="font-semibold mb-3 text-sm">产品类型</h3>
                <div className="flex flex-wrap gap-2">
                  {(['part', 'build', 'peripheral'] as ProductDomain[]).map((domain) => {
                    const config = DOMAIN_CONFIG[domain]
                    const Icon = config.icon
                    const isActive = currentParams.domain === domain
                    return (
                      <Button
                        key={domain}
                        variant={isActive ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => onDomainChange(isActive ? '' : domain)}
                        className="gap-1"
                      >
                        <Icon className="h-4 w-4" />
                        {config.label}
                      </Button>
                    )
                  })}
                </div>
              </div>

              <Separator />

              {/* 电脑配件分类 */}
              {(!currentParams.domain || currentParams.domain === 'part') && (
                <div>
                  <h3 className="font-semibold mb-3 text-sm">电脑配件</h3>
                  {categoriesLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      加载中...
                    </div>
                  ) : groupedCategories.part.length === 0 ? (
                    <p className="text-sm text-muted-foreground">暂无配件分类</p>
                  ) : (
                    <div className="space-y-2">
                      {groupedCategories.part.map((category) => (
                        <label 
                          key={category.id} 
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Checkbox 
                            checked={currentParams.categories.includes(category.slug)}
                            onCheckedChange={() => onCategoryToggle(category.slug)}
                          />
                          <span className="text-sm">{category.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(!currentParams.domain || currentParams.domain === 'part') && <Separator />}

              {/* 整机配置分类 */}
              {(!currentParams.domain || currentParams.domain === 'build') && (
                <div>
                  <h3 className="font-semibold mb-3 text-sm">整机配置</h3>
                  {categoriesLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      加载中...
                    </div>
                  ) : groupedCategories.build.length === 0 ? (
                    <p className="text-sm text-muted-foreground">暂无整机配置</p>
                  ) : (
                    <div className="space-y-2">
                      {groupedCategories.build.map((category) => (
                        <label 
                          key={category.id} 
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Checkbox 
                            checked={currentParams.categories.includes(category.slug)}
                            onCheckedChange={() => onCategoryToggle(category.slug)}
                          />
                          <span className="text-sm">{category.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(!currentParams.domain || currentParams.domain === 'build') && <Separator />}

              {/* 外设设备分类 */}
              {(!currentParams.domain || currentParams.domain === 'peripheral') && (
                <div>
                  <h3 className="font-semibold mb-3 text-sm">外设设备</h3>
                  {categoriesLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      加载中...
                    </div>
                  ) : groupedCategories.peripheral.length === 0 ? (
                    <p className="text-sm text-muted-foreground">暂无外设分类</p>
                  ) : (
                    <div className="space-y-2">
                      {groupedCategories.peripheral.map((category) => (
                        <label 
                          key={category.id} 
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Checkbox 
                            checked={currentParams.categories.includes(category.slug)}
                            onCheckedChange={() => onCategoryToggle(category.slug)}
                          />
                          <span className="text-sm">{category.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <Separator />

              {/* 价格区间 */}
              <div>
                <h3 className="font-semibold mb-3 text-sm">价格区间</h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="mobile-min-price" className="text-xs text-muted-foreground">
                        最低价
                      </Label>
                      <Input
                        id="mobile-min-price"
                        type="number"
                        min="0"
                        placeholder="不限"
                        value={localMinPrice}
                        onChange={(e) => onMinPriceChange(e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div>
                      <Label htmlFor="mobile-max-price" className="text-xs text-muted-foreground">
                        最高价
                      </Label>
                      <Input
                        id="mobile-max-price"
                        type="number"
                        min="0"
                        placeholder="不限"
                        value={localMaxPrice}
                        onChange={(e) => onMaxPriceChange(e.target.value)}
                        className="h-9"
                      />
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => {
                      onApplyPrice()
                      setIsOpen(false)
                    }}
                  >
                    应用筛选
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    }>
      <ProductsContent />
    </Suspense>
  )
}
