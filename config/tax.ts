// 销售税配置

/**
 * 销售税率
 * 例如：0.08 表示 8%
 */
export const TAX_RATE = 0.08

/**
 * 获取税率百分比显示（用于 UI）
 */
export function getTaxRatePercent(): number {
  return TAX_RATE * 100
}

