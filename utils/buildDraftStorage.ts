// 装机编辑状态存储工具（长期保存）
// 用于在 localStorage 中保存用户的装机配置编辑状态

import { BuildConfig } from '@/types/buildConfig'

const BUILD_DRAFT_STORAGE_KEY = 'diy-website-build-draft'

export interface BuildDraft {
  cpu: BuildConfig['cpu']
  gpu: BuildConfig['gpu']
  motherboard: BuildConfig['motherboard']
  memory: BuildConfig['memory']
  storage: BuildConfig['storage']
  psu: BuildConfig['psu']
  case: BuildConfig['case']
  totalPrice: number
  updatedAt: number
}

/**
 * 保存装机编辑状态
 */
export function saveBuildDraft(buildConfig: BuildConfig, totalPrice: number): void {
  try {
    const draft: BuildDraft = {
      cpu: buildConfig.cpu,
      gpu: buildConfig.gpu,
      motherboard: buildConfig.motherboard,
      memory: buildConfig.memory,
      storage: buildConfig.storage,
      psu: buildConfig.psu,
      case: buildConfig.case,
      totalPrice,
      updatedAt: Date.now()
    }
    localStorage.setItem(BUILD_DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch (error) {
    console.error('Failed to save build draft:', error)
  }
}

/**
 * 获取装机编辑状态
 */
export function getBuildDraft(): BuildDraft | null {
  try {
    const stored = localStorage.getItem(BUILD_DRAFT_STORAGE_KEY)
    if (!stored) return null
    
    return JSON.parse(stored) as BuildDraft
  } catch (error) {
    console.error('Failed to get build draft:', error)
    return null
  }
}

/**
 * 清除装机编辑状态
 */
export function clearBuildDraft(): void {
  try {
    localStorage.removeItem(BUILD_DRAFT_STORAGE_KEY)
  } catch (error) {
    console.error('Failed to clear build draft:', error)
  }
}

/**
 * 将 BuildDraft 转换为 BuildConfig
 */
export function buildDraftToConfig(draft: BuildDraft): BuildConfig {
  return {
    cpu: draft.cpu,
    gpu: draft.gpu,
    motherboard: draft.motherboard,
    memory: draft.memory,
    storage: draft.storage,
    psu: draft.psu,
    case: draft.case
  }
}

