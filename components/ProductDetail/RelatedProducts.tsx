'use client'

import Link from 'next/link'
import { getRelatedProducts } from '@/data/products'
import { formatPriceUSD } from '@/utils/price'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface RelatedProductsProps {
  relatedProductIds: (string | number)[]
}

export default function RelatedProducts({ relatedProductIds }: RelatedProductsProps) {
  // 只处理数字 ID（因为 mock 数据的相关产品功能只支持数字 ID）
  const numericIds = relatedProductIds
    .map(id => typeof id === 'string' ? parseInt(id, 10) : id)
    .filter((id): id is number => typeof id === 'number' && !isNaN(id))
  
  const relatedProducts = getRelatedProducts(numericIds).slice(0, 4)

  if (relatedProducts.length === 0) return null

  return (
    <Card className="bg-white">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
          </svg>
          猜你喜欢
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {relatedProducts.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.id}`}
              className="group bg-gray-50 rounded-lg overflow-hidden hover:shadow-md transition-all hover:bg-white border border-transparent hover:border-gray-200"
            >
              <div className="relative aspect-square bg-white overflow-hidden">
                <div
                  className="w-full h-full bg-contain bg-center bg-no-repeat group-hover:scale-105 transition-transform duration-300"
                  style={{ backgroundImage: `url(${product.image})` }}
                />
              </div>
              <div className="p-3">
                <h3 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors min-h-[40px]">
                  {product.name}
                </h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold text-red-600">
                    {formatPriceUSD(product.currentPrice)}
                  </span>
                  {product.originalPrice > product.currentPrice && (
                    <span className="text-xs text-gray-400 line-through">
                      {formatPriceUSD(product.originalPrice)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
