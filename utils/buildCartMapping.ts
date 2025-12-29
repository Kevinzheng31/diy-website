// 整机配置购物车 ID 映射工具
// 将整机配置的 string id 映射为特殊的 number id，避免与产品 ID 冲突

// 整机配置 ID 前缀（使用大数字范围，避免与产品 ID 冲突）
const BUILD_ID_PREFIX = 1000000

// 整机配置 ID 映射表
const buildIdMap: Record<string, number> = {
  entry: BUILD_ID_PREFIX + 1,
  mainstream: BUILD_ID_PREFIX + 2,
  'high-end': BUILD_ID_PREFIX + 3,
  extreme: BUILD_ID_PREFIX + 4
}

// 反向映射表（number -> string）
const reverseBuildIdMap: Record<number, string> = {}
Object.entries(buildIdMap).forEach(([stringId, numberId]) => {
  reverseBuildIdMap[numberId] = stringId
})

/**
 * 将整机配置的 string id 转换为购物车使用的 number id
 */
export function buildIdToCartId(buildId: string): number {
  const cartId = buildIdMap[buildId]
  if (!cartId) {
    throw new Error(`Invalid build ID: ${buildId}`)
  }
  return cartId
}

/**
 * 将购物车的 id 转换回整机配置的 string id
 * @param cartId 购物车 ID（字符串或数字）
 */
export function cartIdToBuildId(cartId: string | number): string | null {
  if (typeof cartId === 'number') {
    return reverseBuildIdMap[cartId] || null
  }
  return null
}

/**
 * 检查一个 cart id 是否是整机配置
 * @param cartId 购物车 ID（字符串或数字）
 */
export function isBuildCartId(cartId: string | number): boolean {
  if (typeof cartId === 'number') {
    return cartId >= BUILD_ID_PREFIX && cartId < BUILD_ID_PREFIX + 1000
  }
  return false
}

// 自定义配件 ID 前缀（用于区分推荐整机和自定义配件）
const CUSTOM_PART_ID_PREFIX = 2000000

/**
 * 将自定义配件的 string id 转换为购物车使用的 number id
 * 使用简单的hash算法确保唯一性
 */
export function customPartIdToCartId(partId: string): number {
  // 使用简单的hash算法
  let hash = 0
  for (let i = 0; i < partId.length; i++) {
    const char = partId.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // 转换为32位整数
  }
  // 确保是正数并加上前缀
  return CUSTOM_PART_ID_PREFIX + Math.abs(hash) % 100000
}

/**
 * 检查一个 cart id 是否是自定义配件
 * @param cartId 购物车 ID（字符串或数字）
 */
export function isCustomPartCartId(cartId: string | number): boolean {
  if (typeof cartId === 'number') {
    return cartId >= CUSTOM_PART_ID_PREFIX && cartId < CUSTOM_PART_ID_PREFIX + 100000
  }
  return false
}

// 自定义装机配置 ID 前缀
const CUSTOM_BUILD_ID_PREFIX = 3000000

/**
 * 生成自定义装机配置的购物车 ID
 * 使用时间戳确保唯一性
 */
export function generateCustomBuildCartId(): number {
  // 使用时间戳的后6位数字，确保唯一性
  const timestamp = Date.now()
  return CUSTOM_BUILD_ID_PREFIX + (timestamp % 1000000)
}

/**
 * 检查一个 cart id 是否是自定义装机配置
 * @param cartId 购物车 ID（字符串或数字）
 */
export function isCustomBuildCartId(cartId: string | number): boolean {
  if (typeof cartId === 'number') {
    return cartId >= CUSTOM_BUILD_ID_PREFIX && cartId < CUSTOM_BUILD_ID_PREFIX + 1000000
  }
  return false
}

