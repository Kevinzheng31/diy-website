/**
 * 订单状态系统工具函数（最小闭环）
 * 
 * 功能：
 * - 定义订单状态枚举（pending, paid, cancelled）
 * - 状态流转规则验证
 * - 权限控制（用户 vs 管理员）
 */

// 订单状态枚举（最小闭环：只包含三种状态）
export type OrderStatus = 
  | 'pending'      // 已下单，未支付
  | 'paid'         // 已支付（占位状态）
  | 'cancelled'    // 已取消

// 所有订单状态列表（用于验证）
export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'cancelled'
]

/**
 * 状态流转规则定义（强约束）
 * 
 * 合法流转：
 * - pending → paid ✅
 * - pending → cancelled ✅
 * - paid → cancelled ❌
 * - cancelled → 任意 ❌
 */
const STATUS_TRANSITION_RULES: Record<OrderStatus, OrderStatus[]> = {
  // 未支付状态：可以支付或取消
  pending: ['paid', 'cancelled'],
  
  // 已支付状态：终态，不允许再变更（不允许取消已支付订单）
  paid: [],
  
  // 已取消状态：终态，不允许再变更
  cancelled: []
}

/**
 * 验证状态流转是否允许（强约束）
 * 
 * @param fromStatus 当前状态
 * @param toStatus 目标状态
 * @param isAdmin 是否为管理员（默认 false，管理员和用户使用相同规则）
 * @returns { allowed: boolean, reason?: string }
 */
export function validateStatusTransition(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
  isAdmin: boolean = false
): { allowed: boolean; reason?: string } {
  // 1. 验证状态值是否有效
  if (!ALL_ORDER_STATUSES.includes(fromStatus)) {
    return {
      allowed: false,
      reason: `无效的当前状态: ${fromStatus}`
    }
  }

  if (!ALL_ORDER_STATUSES.includes(toStatus)) {
    return {
      allowed: false,
      reason: `无效的目标状态: ${toStatus}`
    }
  }

  // 2. 如果状态相同，不允许（没有意义）
  if (fromStatus === toStatus) {
    return {
      allowed: false,
      reason: '状态未发生变化'
    }
  }

  // 3. 检查全局流转规则（管理员和用户使用相同规则）
  const allowedTransitions = STATUS_TRANSITION_RULES[fromStatus]

  // 4. 检查目标状态是否在允许列表中
  if (!allowedTransitions.includes(toStatus)) {
    return {
      allowed: false,
      reason: `订单状态不允许从 ${fromStatus} 变为 ${toStatus}`
    }
  }

  return {
    allowed: true
  }
}

/**
 * 获取状态的中文显示文本
 */
export function getStatusText(status: OrderStatus): string {
  const statusMap: Record<OrderStatus, string> = {
    pending: '未支付',
    paid: '已支付',
    cancelled: '已取消'
  }
  return statusMap[status] || status
}

/**
 * 获取状态的显示颜色类名（用于 Tailwind CSS）
 */
export function getStatusColor(status: OrderStatus): string {
  const colorMap: Record<OrderStatus, string> = {
    pending: 'text-yellow-600 bg-yellow-50',
    paid: 'text-blue-600 bg-blue-50',
    cancelled: 'text-gray-600 bg-gray-50'
  }
  return colorMap[status] || 'text-gray-600 bg-gray-50'
}

/**
 * 判断状态是否为终态（不允许再变更）
 */
export function isTerminalStatus(status: OrderStatus): boolean {
  return ['paid', 'cancelled'].includes(status)
}

/**
 * 判断状态变更是否需要回滚库存
 */
export function requiresStockRollback(fromStatus: OrderStatus, toStatus: OrderStatus): boolean {
  // 只有 pending → cancelled 需要回滚库存
  return fromStatus === 'pending' && toStatus === 'cancelled'
}

