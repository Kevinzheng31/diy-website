// 分类相关的类型定义

/**
 * 分类数据结构（数据库字段，snake_case）
 */
export interface Category {
  id: string
  name: string
  slug: string
  image_url?: string | null
  icon_url?: string | null
  created_at?: string | null
  updated_at?: string | null
}

/**
 * 创建/更新分类的请求数据
 */
export interface CreateCategoryInput {
  name: string
  slug: string
  image_url?: string
  icon_url?: string
}

export interface UpdateCategoryInput extends Partial<CreateCategoryInput> {
  id: string
}

// 注意：getCategoryImage 函数已移至 utils/getCategoryImage.ts
// 这里保留类型定义，实际使用请从 utils/getCategoryImage 导入

