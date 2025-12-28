'use client'

import ProductImages from './ProductImages'
import ProductInfo from './ProductInfo'
import ProductSpecs from './ProductSpecs'
import ProductDescription from './ProductDescription'
import RelatedProducts from './RelatedProducts'

interface ProductDetailProps {
  product: {
    id: number
    name: string
    brand: string
    category: string
    images: string[]
    originalPrice: number
    currentPrice: number
    rating: number
    reviews: number
    stock: number
    badge?: string
    description: string
    features: string[]
    specs: { [key: string]: string }
    relatedProducts: number[]
  }
}

export default function ProductDetail({ product }: ProductDetailProps) {
  return (
    <div className="container mx-auto px-4 py-8">
      {/* 主要内容区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* 左侧：产品图片 */}
        <div>
          <ProductImages images={product.images} name={product.name} />
        </div>

        {/* 右侧：产品信息 */}
        <div>
          <ProductInfo
            id={product.id}
            name={product.name}
            brand={product.brand}
            category={product.category}
            originalPrice={product.originalPrice}
            currentPrice={product.currentPrice}
            rating={product.rating}
            reviews={product.reviews}
            stock={product.stock}
            badge={product.badge}
          />
        </div>
      </div>

      {/* 产品描述和规格 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        <ProductDescription
          description={product.description}
          features={product.features}
        />
        <ProductSpecs specs={product.specs} />
      </div>

      {/* 相关产品 */}
      <RelatedProducts relatedProductIds={product.relatedProducts} />
    </div>
  )
}

