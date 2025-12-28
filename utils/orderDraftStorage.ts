// 临时订单存储工具（一次性订单）
// 用于在 localStorage 中保存"立即购买"创建的临时订单

import { BuildConfig } from '@/types/buildConfig'

const ORDER_DRAFT_STORAGE_KEY = 'diy-website-order-draft'

export interface OrderDraft {
  items: {
    cpu: BuildConfig['cpu']
    gpu: BuildConfig['gpu']
    motherboard: BuildConfig['motherboard']
    memory: BuildConfig['memory']
    storage: BuildConfig['storage']
    psu: BuildConfig['psu']
    case: BuildConfig['case']
    totalPrice: number
  }
  from: 'pc-builder'
  paid: boolean
  createdAt: number
}

/**
 * 保存临时订单
 */
export function saveOrderDraft(buildConfig: BuildConfig, totalPrice: number): void {
  try {
    const draft: OrderDraft = {
      items: {
        cpu: buildConfig.cpu,
        gpu: buildConfig.gpu,
        motherboard: buildConfig.motherboard,
        memory: buildConfig.memory,
        storage: buildConfig.storage,
        psu: buildConfig.psu,
        case: buildConfig.case,
        totalPrice
      },
      from: 'pc-builder',
      paid: false,
      createdAt: Date.now()
    }
    localStorage.setItem(ORDER_DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch (error) {
    console.error('Failed to save order draft:', error)
  }
}

/**
 * 获取临时订单
 */
export function getOrderDraft(): OrderDraft | null {
  try {
    const stored = localStorage.getItem(ORDER_DRAFT_STORAGE_KEY)
    if (!stored) return null
    
    return JSON.parse(stored) as OrderDraft
  } catch (error) {
    console.error('Failed to get order draft:', error)
    return null
  }
}

/**
 * 清除临时订单
 */
export function clearOrderDraft(): void {
  try {
    localStorage.removeItem(ORDER_DRAFT_STORAGE_KEY)
  } catch (error) {
    console.error('Failed to clear order draft:', error)
  }
}

/**
 * 标记临时订单为已支付
 */
export function markOrderDraftAsPaid(): void {
  try {
    const draft = getOrderDraft()
    if (draft) {
      draft.paid = true
      localStorage.setItem(ORDER_DRAFT_STORAGE_KEY, JSON.stringify(draft))
    }
  } catch (error) {
    console.error('Failed to mark order draft as paid:', error)
  }
}

