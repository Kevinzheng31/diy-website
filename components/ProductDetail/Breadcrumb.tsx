'use client'

import Link from 'next/link'

interface BreadcrumbProps {
  category: string
  productName: string
}

export default function Breadcrumb({ category, productName }: BreadcrumbProps) {
  // 将分类名称转换为 URL 友好的格式
  const categorySlug = category.toLowerCase().replace(/\s+/g, '-')
  
  return (
    <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
      <Link 
        href="/" 
        className="hover:text-blue-600 transition-colors"
      >
        首页
      </Link>
      <span className="text-gray-300">/</span>
      <Link 
        href="/products" 
        className="hover:text-blue-600 transition-colors"
      >
        全部商品
      </Link>
      <span className="text-gray-300">/</span>
      <Link 
        href={`/categories/${categorySlug}`} 
        className="hover:text-blue-600 transition-colors"
      >
        {category}
      </Link>
      <span className="text-gray-300">/</span>
      <span className="text-gray-700 font-medium truncate max-w-[200px]" title={productName}>
        {productName}
      </span>
    </nav>
  )
}
