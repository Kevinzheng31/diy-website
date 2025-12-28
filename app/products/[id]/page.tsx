import ProductDetail from '@/components/ProductDetail'
import { getProductByIdString } from '@/data/products'

// 从统一数据源获取产品
async function getProduct(id: string) {
  const product = getProductByIdString(id)
  // 如果找不到产品，返回第一个产品作为默认
  if (!product) {
    const defaultProduct = getProductByIdString('1')
    if (!defaultProduct) {
      throw new Error('Product not found')
    }
    return defaultProduct
  }
  return product
}

export default async function ProductPage({
  params
}: {
  params: { id: string }
}) {
  const product = await getProduct(params.id)

  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetail product={product} />
    </div>
  )
}

