import ProductDetail from '@/components/ProductDetail'
import { loadProductWithActiveDeal } from '@/utils/productLoaderServer'
import { notFound } from 'next/navigation'

/** 同时加载商品与当日有效今日特价，供详情页展示与首页今日特价一致的价格/折扣/库存 */
async function getProductWithDeal(id: string) {
  const { product, activeDeal } = await loadProductWithActiveDeal(id)
  if (!product) notFound()
  return { product, activeDeal }
}

export default async function ProductPage({
  params
}: {
  params: { id: string }
}) {
  const { product, activeDeal } = await getProductWithDeal(params.id)
  return <ProductDetail product={product} activeDeal={activeDeal} />
}

