'use client'

import Link from 'next/link'
import { getRelatedProducts } from '@/data/products'
import { formatPriceUSD } from '@/utils/price'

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
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">相关产品</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {relatedProducts.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.id}`}
            className="group border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
          >
            <div className="relative h-48 bg-gray-100">
              <div
                className="w-full h-full bg-cover bg-center group-hover:scale-110 transition-transform duration-300"
                style={{ backgroundImage: `url(${product.image})` }}
              />
            </div>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                {product.name}
              </h3>
              {/* rating 和 reviews 字段已从数据库中移除，不再显示评分和评价 */}
              {/* {product.reviews > 0 && (
                <div className="flex items-center mb-2">
                  <span className="text-xs text-gray-600">{product.reviews} 条评价</span>
                </div>
              )} */}
              <div className="flex items-center space-x-2">
                <span className="text-lg font-bold text-red-600">
                  {formatPriceUSD(product.currentPrice)}
                </span>
                {product.originalPrice > product.currentPrice && (
                  <span className="text-sm text-gray-500 line-through">
                    {formatPriceUSD(product.originalPrice)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

