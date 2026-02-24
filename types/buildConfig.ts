// 自定义装机配置数据模型

import { Part, PartType } from '@/data/parts'

/** 装机页模式：edit=编辑/选配，replace=替换模式（仅更换、禁止加购），checkout=已选择方案去购物车 */
export type BuildMode = 'edit' | 'replace' | 'checkout'

// 装机配置接口
export interface BuildConfig {
  cpu: Part | null
  gpu: Part | null
  motherboard: Part | null
  memory: Part | null
  storage: Part | null
  psu: Part | null
  case: Part | null
}

// 兼容性警告级别（保留向后兼容）
export type CompatibilityLevel = 'warning' | 'error'

// 兼容性警告（保留向后兼容）
export interface CompatibilityWarning {
  message: string
  level: CompatibilityLevel
}

// 新的兼容性结果类型（推荐使用）
export type { CompatibilityLevel as CompatibilityLevelNew, CompatibilityResult } from '@/core/compatibility'

// 创建空的配置
export function createEmptyBuildConfig(): BuildConfig {
  return {
    cpu: null,
    gpu: null,
    motherboard: null,
    memory: null,
    storage: null,
    psu: null,
    case: null
  }
}

// 计算配置总价
export function calculateTotalPrice(config: BuildConfig): number {
  return (
    (config.cpu?.price || 0) +
    (config.gpu?.price || 0) +
    (config.motherboard?.price || 0) +
    (config.memory?.price || 0) +
    (config.storage?.price || 0) +
    (config.psu?.price || 0) +
    (config.case?.price || 0)
  )
}

// 获取配件类型的中文名称
export function getPartTypeName(type: PartType): string {
  const names: Record<PartType, string> = {
    cpu: 'CPU',
    gpu: '显卡',
    motherboard: '主板',
    memory: '内存',
    storage: '存储',
    psu: '电源',
    case: '机箱'
  }
  return names[type]
}

