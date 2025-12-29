import ProductDetail from '@/components/ProductDetail'
import { loadProductServer } from '@/utils/productLoaderServer'
import { notFound } from 'next/navigation'

// 从数据库或 mock 数据获取产品
async function getProduct(id: string) {
  // 优先从数据库查询，如果数据库没有则 fallback 到 mock 数据
  const product = await loadProductServer(id)
  
  if (!product) {
    // 如果都找不到，返回 404
    notFound()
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

