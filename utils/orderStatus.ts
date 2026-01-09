/**
 * 订单状态系统工具函数
 * 
 * 功能：
 * - 定义订单状态枚举
 * - 状态流转规则验证
 * - 权限控制（用户 vs 管理员）
 */

// 订单状态枚举
export type OrderStatus = 
  | 'pending'      // 未支付
  | 'paid'         // 已支付
  | 'processing'   // 打包中
  | 'shipped'      // 已发货
  | 'completed'    // 已完成
  | 'cancelled'    // 已取消
  | 'refunding'    // 退款中
  | 'refunded'     // 已退款

// 所有订单状态列表（用于验证）
export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'completed',
  'cancelled',
  'refunding',
  'refunded'
]

/**
 * 状态流转规则定义
 * 
 * 格式：{ [fromStatus]: [允许的目标状态列表] }
 * 
 * 规则说明：
 * - pending → paid / cancelled（用户支付或取消）
 * - paid → processing（商家开始处理）
 * - processing → shipped（商家发货）
 * - shipped → completed（用户确认收货）
 * - paid/processing/shipped → refunding（申请退款）
 * - refunding → refunded（退款完成）
 */
const STATUS_TRANSITION_RULES: Record<OrderStatus, OrderStatus[]> = {
  // 未支付状态：可以支付或取消
  pending: ['paid', 'cancelled'],
  
  // 已支付状态：可以进入处理流程，也可以申请退款
  paid: ['processing', 'refunding'],
  
  // 打包中状态：可以发货，也可以申请退款
  processing: ['shipped', 'refunding'],
  
  // 已发货状态：可以确认收货，也可以申请退款
  shipped: ['completed', 'refunding'],
  
  // 已完成状态：终态，不允许再变更
  completed: [],
  
  // 已取消状态：终态，不允许再变更
  cancelled: [],
  
  // 退款中状态：只能变为已退款
  refunding: ['refunded'],
  
  // 已退款状态：终态，不允许再变更
  refunded: []
}

/**
 * 用户权限定义
 * 
 * 普通用户可以执行的状态变更：
 * - pending → cancelled（取消未支付订单）
 * - shipped → completed（确认收货）
 */
const USER_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['cancelled'],
  paid: [],
  processing: [],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
  refunding: [],
  refunded: []
}

/**
 * 验证状态流转是否允许
 * 
 * @param fromStatus 当前状态
 * @param toStatus 目标状态
 * @param isAdmin 是否为管理员（默认 false）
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

  // 3. 如果是管理员，检查全局流转规则
  // 如果是普通用户，检查用户权限规则
  const allowedTransitions = isAdmin 
    ? STATUS_TRANSITION_RULES[fromStatus] 
    : USER_ALLOWED_TRANSITIONS[fromStatus]

  // 4. 检查目标状态是否在允许列表中
  if (!allowedTransitions.includes(toStatus)) {
    const roleText = isAdmin ? '管理员' : '用户'
    return {
      allowed: false,
      reason: `${roleText}不允许将订单从 "${fromStatus}" 变更为 "${toStatus}"`
    }
  }

  // 5. 再次验证全局规则（确保即使是管理员也不能违反业务规则）
  if (!STATUS_TRANSITION_RULES[fromStatus].includes(toStatus)) {
    return {
      allowed: false,
      reason: `业务规则不允许从 "${fromStatus}" 变更为 "${toStatus}"`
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
    processing: '打包中',
    shipped: '已发货',
    completed: '已完成',
    cancelled: '已取消',
    refunding: '退款中',
    refunded: '已退款'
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
    processing: 'text-purple-600 bg-purple-50',
    shipped: 'text-indigo-600 bg-indigo-50',
    completed: 'text-green-600 bg-green-50',
    cancelled: 'text-gray-600 bg-gray-50',
    refunding: 'text-orange-600 bg-orange-50',
    refunded: 'text-red-600 bg-red-50'
  }
  return colorMap[status] || 'text-gray-600 bg-gray-50'
}

/**
 * 判断状态是否为终态（不允许再变更）
 */
export function isTerminalStatus(status: OrderStatus): boolean {
  return ['completed', 'cancelled', 'refunded'].includes(status)
}

