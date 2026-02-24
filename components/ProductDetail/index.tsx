'use client'

import ProductImages from './ProductImages'
import ProductHeader from './ProductHeader'
import ProductTabs from './ProductTabs'
import BuyBox from './BuyBox'

import { NormalizedProduct, ActiveDailyDeal } from '@/types/product'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'

interface ProductDetailProps {
  product: NormalizedProduct
  activeDeal?: ActiveDailyDeal | null
}

/** 保证价格至少 0.01、节省金额非负，并保留 2 位小数 */
function normalizeDealDisplay(deal: ActiveDailyDeal) {
  const original = Math.round(Number(deal.original_price) * 100) / 100
  let dealPrice = Math.round(Number(deal.deal_price) * 100) / 100
  if (dealPrice <= 0) dealPrice = Math.max(0.01, original * 0.99)
  const saved = Math.max(0, Math.round(Number(deal.saved_amount) * 100) / 100)
  const percent = Math.round(Number(deal.discount_percent) * 100) / 100
  return { originalPrice: original, currentPrice: dealPrice, savedAmount: saved, discountPercent: percent }
}

export default function ProductDetail({ product, activeDeal = null }: ProductDetailProps) {
  const condition = product.conditionInfo?.condition || 'new'

  const useDeal = activeDeal != null
  const display = useDeal
    ? normalizeDealDisplay(activeDeal)
    : { originalPrice: product.originalPrice, currentPrice: product.currentPrice, savedAmount: product.originalPrice - product.currentPrice, discountPercent: product.originalPrice > 0 ? Math.round(((product.originalPrice - product.currentPrice) / product.originalPrice) * 10000) / 100 : 0 }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="mb-6">
          <ProductHeader
            name={product.name}
            subtitle={product.subtitle}
            brand={product.brand}
            category={product.category}
            categorySlug={product.categorySlug}
            condition={condition}
            isDeal={product.isDeal || useDeal}
            originalPrice={display.originalPrice}
            currentPrice={display.currentPrice}
            discountPercent={display.discountPercent}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
          <div className="lg:col-span-3 space-y-6">
            <ProductImages
              images={product.images?.length ? product.images : [product.image || PLACEHOLDER_IMAGE]}
              name={product.name}
            />
          </div>

          <div className="lg:col-span-2">
            <BuyBox
              id={product.id}
              name={product.name}
              originalPrice={display.originalPrice}
              currentPrice={display.currentPrice}
              savedAmount={useDeal ? display.savedAmount : undefined}
              stock={product.stock}
              skuType={product.skuType || 'product'}
              specs={product.specs}
              imageUrl={product.images?.[0] || product.image || PLACEHOLDER_IMAGE}
              status={product.status || 'active'}
              derived_status={product.derived_status}
              sourceLabel={useDeal ? '今日特价' : undefined}
            />
          </div>
        </div>

        {/* C. 商品信息 Tabs */}
        <div className="mb-6">
          <ProductTabs
            specs={product.specs}
            conditionInfo={product.conditionInfo}
            description={product.description}
            features={product.features}
          />
        </div>
      </div>
    </div>
  )
}
