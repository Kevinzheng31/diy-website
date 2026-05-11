export type ProductDomain = 'part' | 'build' | 'peripheral'

export const PRODUCT_DOMAINS: Record<ProductDomain, { label: string; description: string }> = {
  part: { label: '电脑配件', description: 'CPU、主板、显卡、内存、存储等' },
  build: { label: '整机配置', description: '入门级到旗舰级整机方案' },
  peripheral: { label: '外设设备', description: '鼠标、键盘、显示器、耳机等' },
}

export interface Category {
  id: string
  name: string
  name_zh?: string | null
  name_en?: string | null
  name_en_manual?: boolean
  slug: string
  domain?: ProductDomain | null
  sort_order?: number | null
  image_url?: string | null
  icon_url?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export interface CategoriesByDomain {
  part: Category[]
  build: Category[]
  peripheral: Category[]
}

export interface CreateCategoryInput {
  name: string
  slug: string
  domain?: ProductDomain
  sort_order?: number
  image_url?: string
  icon_url?: string
}

export interface UpdateCategoryInput extends Partial<CreateCategoryInput> {
  id: string
}
