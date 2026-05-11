/** AI 装机配置生成 API 返回类型 */

/** 配件类型 */
export type AiBuildPartType =
  | 'CPU'
  | 'CPU Cooler'
  | 'Motherboard'
  | 'RAM'
  | 'GPU'
  | 'Storage'
  | 'PSU'
  | 'Case'
  | 'Extra'

/** 单个配件详情 */
export interface AiBuildPart {
  type: AiBuildPartType
  name: string
  brand: string
  quantity: number
  color: string
  unit_price: number
  total_price: number
  note: string
}

/** 预算关系 */
export type BudgetRelation = 'below' | 'close' | 'above'

/** 单套配置方案 */
export interface AiBuildItem {
  title: string
  /** 配置定位：游戏性能优先 / 剪辑友好 / 综合均衡 / 性价比取向 / 办公高效 等 */
  focus: string
  summary: string
  /** 整机总价（USD） */
  subtotal: number
  /** 实时总价（USD） */
  total_price_realtime?: number
  /** 平均性价比分数 */
  value_score?: number
  /** 推荐原因 */
  recommendation_reason?: string
  /** 市场价格最新更新时间 */
  market_last_updated?: string
  /** 与用户预算的关系 */
  budget_relation: BudgetRelation
  /** 9 大配件列表 */
  parts: AiBuildPart[]
}

/** API 响应结构 */
export interface AiBuildResponse {
  builds: AiBuildItem[]
}
