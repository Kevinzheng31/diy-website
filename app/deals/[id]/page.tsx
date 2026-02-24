import ProductDetail from '@/components/ProductDetail'
import { NormalizedProduct, ProductCondition } from '@/types/product'
import { supabaseServer } from '@/lib/supabaseServer'
import { notFound } from 'next/navigation'
import { getDerivedStatus } from '@/utils/productAvailability'

function mapDealTypeToCondition(dealType: string | null): ProductCondition {
  switch (dealType) {
    case 'used':
      return 'used'
    case 'like_new':
      return 'like_new'
    case 'clearance':
      return 'refurbished'
    case 'new_deal':
    default:
      return 'new'
  }
}

function getConditionLabel(condition: ProductCondition): string {
  switch (condition) {
    case 'new':
      return 'New'
    case 'like_new':
      return 'Like New'
    case 'refurbished':
      return 'Refurbished'
    case 'used':
      return 'Used'
    default:
      return 'Unknown'
  }
}

async function getDealProduct(id: string): Promise<NormalizedProduct | null> {
  try {
    const { data, error } = await supabaseServer
      .from('super_deal_products')
      .select(`
        id,
        title,
        subtitle,
        deal_type,
        cover_image,
        gallery,
        original_price,
        deal_price,
        discount_percent,
        stock,
        status,
        description,
        specs
      `)
      .eq('id', id)
      .maybeSingle()

    if (error) {
      console.error('[Deals Detail] Query error:', error)
      return null
    }

    if (!data) {
      console.log('[Deals Detail] Deal not found:', id)
      return null
    }

    let currentPrice = data.deal_price
    if (!currentPrice && data.discount_percent && data.original_price) {
      currentPrice = data.original_price * (1 - data.discount_percent / 100)
    }
    currentPrice = currentPrice || data.original_price || 0

    const mainImage = data.cover_image || '/images/placeholder.png'
    let images: string[] = []
    if (data.gallery && Array.isArray(data.gallery) && data.gallery.length > 0) {
      images = data.gallery as string[]
      if (!images.includes(mainImage)) {
        images = [mainImage, ...images]
      }
    } else {
      images = [mainImage]
    }

    const condition = mapDealTypeToCondition(data.deal_type)
    const conditionLabel = getConditionLabel(condition)

    const derivedStatus = getDerivedStatus({
      status: data.status || 'OFF_SALE',
      stock: data.stock || 0,
    })

    let specs: { [key: string]: string } = {}
    if (data.specs && typeof data.specs === 'object') {
      Object.entries(data.specs as object).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          specs[key] = String(value)
        }
      })
    }
    specs['Condition'] = conditionLabel

    const features: string[] = []
    if (data.description) {
      const lines = data.description.split(/[\n\r]+/).filter((line: string) => line.trim().length > 0)
      if (lines.length > 1) {
        features.push(...lines.slice(0, 5).map((line: string) => line.trim()))
      }
    }

    const normalizedProduct: NormalizedProduct = {
      id: data.id,
      name: data.title || 'Unnamed Product',
      subtitle: data.subtitle || undefined,
      brand: 'Super Deal',
      category: 'Super Deal',
      categorySlug: 'deals',
      skuType: 'super_deal',
      image: mainImage,
      images: images,
      originalPrice: data.original_price || 0,
      currentPrice: currentPrice,
      stock: data.stock || 0,
      status: data.status || 'OFF_SALE',
      derived_status: derivedStatus,
      isDeal: true,
      conditionInfo: {
        condition: condition,
        conditionNote: data.deal_type === 'used'
          ? 'Used item, please check description for details'
          : data.deal_type === 'like_new'
            ? 'Like new, only opened for inspection'
            : data.deal_type === 'clearance'
              ? 'Clearance sale, limited quantity'
              : 'New item, limited time offer',
        supportReturn: true,
        warrantyNote: '7-day return policy (subject to terms)',
      },
      description: data.description || 'No description available',
      features: features.length > 0 ? features : ['Special deal', 'Great value'],
      specs: specs,
      relatedProducts: [],
    }

    return normalizedProduct
  } catch (error) {
    console.error('[Deals Detail] Failed to load product:', error)
    return null
  }
}

export default async function DealDetailPage({
  params
}: {
  params: { id: string }
}) {
  const product = await getDealProduct(params.id)

  if (!product) {
    notFound()
  }

  return <ProductDetail product={product} />
}

export async function generateMetadata({
  params
}: {
  params: { id: string }
}) {
  const product = await getDealProduct(params.id)

  if (!product) {
    return {
      title: 'Product Not Found - Super Deal',
    }
  }

  return {
    title: `${product.name} - Super Deal`,
    description: product.description || `${product.name} at special price`,
  }
}
