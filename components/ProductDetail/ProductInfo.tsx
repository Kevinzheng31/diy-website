'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Breadcrumb from './Breadcrumb'

interface ProductInfoProps {
  name: string
  brand: string
  category: string
  originalPrice: number
  currentPrice: number
  stock?: number
  badge?: string
  specs?: { [key: string]: string }
  features?: string[]
}

export default function ProductInfo({
  name,
  brand,
  category,
  originalPrice,
  currentPrice,
  badge,
  specs = {},
  features = []
}: ProductInfoProps) {
  const discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
  const hasDiscount = originalPrice > currentPrice && discount > 0
  
  // 生成完整的商品标题（品牌 + 名称）
  const fullTitle = brand && !name.toLowerCase().includes(brand.toLowerCase()) 
    ? `${brand} ${name}` 
    : name

  // 从 specs 生成 Key Features 列表
  const keyFeatures = Object.entries(specs).slice(0, 6)
  
  // 生成品牌搜索链接
  const brandSearchUrl = `/products?brand=${encodeURIComponent(brand)}`
  
  // 生成分类链接（使用 slug 格式）
  const categorySlug = category.toLowerCase().replace(/\s+/g, '-')
  const categoryUrl = `/categories/${categorySlug}`
  
  // 根据分类和品牌生成适当的 badges
  const badges: Array<{ label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = []
  if (badge) {
    badges.push({ label: badge, variant: 'default' })
  }
  if (hasDiscount && discount >= 10) {
    badges.push({ label: `${discount}% OFF`, variant: 'destructive' })
  }

  return (
    <div className="space-y-6">
      {/* 面包屑导航 */}
      <Breadcrumb category={category} productName={name} />
      
      {/* 商品主信息卡片 */}
      <Card className="bg-white">
        <CardContent className="p-6 space-y-4">
          {/* 品牌和分类 - 真实链接 */}
          <div className="flex items-center gap-2">
            <Link 
              href={brandSearchUrl}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              {brand}
            </Link>
            <span className="text-gray-300">|</span>
            <Link 
              href={categoryUrl}
              className="text-sm text-gray-500 hover:text-blue-600 hover:underline"
            >
              {category}
            </Link>
          </div>
          
          {/* 商品完整标题 */}
          <h1 className="text-2xl font-bold text-gray-900 leading-tight">
            {fullTitle}
          </h1>
          
          {/* 标签 Badges */}
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {badges.map((b, index) => (
                <Badge key={index} variant={b.variant}>
                  {b.label}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Key Features 卡片 */}
      {keyFeatures.length > 0 && (
        <Card className="bg-white">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              核心规格
            </h3>
            <div className="space-y-3">
              {keyFeatures.map(([key, value], index) => (
                <div 
                  key={index} 
                  className="flex items-start py-2 border-b border-gray-50 last:border-0"
                >
                  <span className="w-28 flex-shrink-0 text-sm text-gray-500 font-medium">
                    {key}
                  </span>
                  <span className="text-sm text-gray-900 flex-1">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* 产品特性列表 */}
      {features.length > 0 && (
        <Card className="bg-white">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              产品亮点
            </h3>
            <ul className="space-y-2">
              {features.map((feature, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                  <svg className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
