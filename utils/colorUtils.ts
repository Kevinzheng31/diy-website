/**
 * 颜色工具函数 - 自动适配文字颜色
 * 
 * 功能：
 * 1. 根据背景颜色自动选择最合适的文字颜色（白色或黑色）
 * 2. 计算颜色对比度，确保符合 WCAG 4.5:1 标准
 * 3. 提供对比度检查工具
 */

/**
 * 将十六进制颜色转换为 RGB
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null
}

/**
 * 计算相对亮度（Relative Luminance）
 * 根据 WCAG 2.1 标准
 */
function getLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((val) => {
    val = val / 255
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}

/**
 * 计算两个颜色之间的对比度
 * 返回值范围：1（无对比度）到 21（最大对比度）
 */
export function getContrastRatio(
  color1: string,
  color2: string
): number {
  const rgb1 = hexToRgb(color1)
  const rgb2 = hexToRgb(color2)

  if (!rgb1 || !rgb2) {
    return 1
  }

  const lum1 = getLuminance(rgb1.r, rgb1.g, rgb1.b)
  const lum2 = getLuminance(rgb2.r, rgb2.g, rgb2.b)

  const lighter = Math.max(lum1, lum2)
  const darker = Math.min(lum1, lum2)

  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * 检查对比度是否符合 WCAG 标准
 * @param color1 前景颜色（文字）
 * @param color2 背景颜色
 * @param level 'AA' 或 'AAA'，默认 'AA'（4.5:1）
 * @returns 是否符合标准
 */
export function checkContrast(
  color1: string,
  color2: string,
  level: 'AA' | 'AAA' = 'AA'
): boolean {
  const ratio = getContrastRatio(color1, color2)
  const minRatio = level === 'AA' ? 4.5 : 7
  return ratio >= minRatio
}

/**
 * 根据背景颜色自动选择最合适的文字颜色
 * @param backgroundColor 背景颜色（十六进制，如 '#FFFFFF' 或 'FFFFFF'）
 * @returns 最合适的文字颜色：'#000000'（黑色）或 '#FFFFFF'（白色）
 * 
 * 说明：
 * - 如果背景是浅色，返回黑色文字（对比度更高）
 * - 如果背景是深色，返回白色文字（对比度更高）
 * - 确保对比度 ≥ 4.5:1
 */
export function getOptimalTextColor(backgroundColor: string): string {
  // 标准化颜色格式（移除 # 号）
  const normalizedColor = backgroundColor.replace('#', '')
  
  // 转换为 RGB
  const rgb = hexToRgb(`#${normalizedColor}`)
  if (!rgb) {
    // 如果无法解析，默认返回黑色
    return '#000000'
  }

  // 计算背景亮度
  const luminance = getLuminance(rgb.r, rgb.g, rgb.b)

  // 计算黑色和白色文字与背景的对比度
  const blackContrast = getContrastRatio('#000000', `#${normalizedColor}`)
  const whiteContrast = getContrastRatio('#FFFFFF', `#${normalizedColor}`)

  // 选择对比度更高的颜色
  // 如果对比度都 ≥ 4.5:1，选择对比度更高的
  // 如果只有一个 ≥ 4.5:1，选择那个
  // 如果都 < 4.5:1，选择对比度更高的（虽然不符合标准，但至少更清晰）
  if (blackContrast >= 4.5 && whiteContrast >= 4.5) {
    return blackContrast > whiteContrast ? '#000000' : '#FFFFFF'
  } else if (blackContrast >= 4.5) {
    return '#000000'
  } else if (whiteContrast >= 4.5) {
    return '#FFFFFF'
  } else {
    // 都不符合标准，选择对比度更高的
    return blackContrast > whiteContrast ? '#000000' : '#FFFFFF'
  }
}

/**
 * 获取语义化文字颜色类名
 * 根据背景类型返回对应的 Tailwind 类名
 * 
 * @param backgroundType 背景类型：'surface' | 'dark' | 'image' | 'card' | 'banner'
 * @returns 对应的文字颜色类名
 */
export function getTextColorClass(backgroundType: 'surface' | 'dark' | 'image' | 'card' | 'banner'): string {
  switch (backgroundType) {
    case 'surface':
      return 'text-on-surface'
    case 'dark':
      return 'text-on-dark'
    case 'image':
      return 'text-on-image'
    case 'card':
      return 'text-primary'
    case 'banner':
      return 'text-on-dark'
    default:
      return 'text-primary'
  }
}

/**
 * 示例使用：
 * 
 * // 1. 检查对比度
 * const contrast = getContrastRatio('#FFFFFF', '#000000') // 21:1
 * const isValid = checkContrast('#6B7280', '#FFFFFF') // true (4.5:1)
 * 
 * // 2. 自动选择文字颜色
 * const textColor = getOptimalTextColor('#FF5733') // '#FFFFFF' (橙色背景用白色文字)
 * const textColor2 = getOptimalTextColor('#F9FAFB') // '#000000' (浅灰背景用黑色文字)
 * 
 * // 3. 获取语义化类名
 * const className = getTextColorClass('banner') // 'text-on-dark'
 */

