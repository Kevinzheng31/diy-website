/**
 * 组装服务配置（管理员可在此或通过后台开关控制）
 * - enabled: 是否开放组装服务选项
 * - priceCents: 组装服务价格（单位：分），便于与订单系统一致
 */
export const assemblyServiceConfig = {
  /** 是否启用组装服务（管理员后台可改为从 API 读取） */
  enabled: true,
  /** 组装服务价格（分），例如 19900 = 199 元 */
  priceCents: 19900,
}

export function getAssemblyServicePrice(): number {
  return assemblyServiceConfig.priceCents / 100
}

export function isAssemblyServiceEnabled(): boolean {
  return assemblyServiceConfig.enabled
}
