/**
 * 首页模块配置类型定义
 * 为未来 CMS 扩展做准备
 */

/**
 * 模块 ID 枚举
 */
export type HomeModuleId =
  | 'buildCenterHero'
  | 'hero'
  | 'todayDeals'
  | 'hotProducts'
  | 'newArrivals'
  | 'sceneGuide'
  | 'trustBadges'

/**
 * 单个模块配置
 */
export interface HomeModuleConfig {
  id: HomeModuleId
  enabled: boolean
  order: number
  // 可扩展字段（为 CMS 预留）
  customTitle?: string
  customSubtitle?: string
  maxItems?: number
}

/**
 * 首页所有模块配置
 */
export interface HomePageConfig {
  modules: HomeModuleConfig[]
}

/**
 * 默认首页配置
 * 顺序：装机中心首屏 -> Hero -> 今日特价 -> 热销 -> 新品 -> 场景导购 -> 平台保障
 */
export const DEFAULT_HOME_CONFIG: HomePageConfig = {
  modules: [
    { id: 'buildCenterHero', enabled: true, order: 0 },
    { id: 'hero', enabled: true, order: 1 },
    { id: 'todayDeals', enabled: true, order: 2, maxItems: 6 },
    { id: 'hotProducts', enabled: true, order: 3, maxItems: 4 },
    { id: 'newArrivals', enabled: true, order: 4, maxItems: 4 },
    { id: 'sceneGuide', enabled: true, order: 5 },
    { id: 'trustBadges', enabled: true, order: 6 },
  ]
}

/**
 * 通用模块 Props 接口
 */
export interface HomeSectionProps {
  enabled?: boolean
  className?: string
}
