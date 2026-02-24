/**
 * 商品/占位图统一兜底路径
 * 禁止使用外部占位图（如 via.placeholder.com），以免 SSR 时 Next/Image 拉取失败导致 500。
 */
export const PLACEHOLDER_IMAGE = '/images/placeholder.png'
