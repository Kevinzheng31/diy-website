'use client'

import Footer from '@/components/Footer'
import { useHomeRefresh } from '@/components/HomeRefreshContext'
import { ModuleErrorBoundary } from '@/components/ErrorBoundary/ModuleErrorBoundary'
import {
  HomeSectionBuildCenterHero,
  HomeSectionTodayDeals,
  HomeSectionHotProducts,
  HomeSectionNewArrivals,
  HomeSectionSceneGuide,
  HomeSectionTrustBadges,
} from '@/components/home'
import { DEFAULT_HOME_CONFIG, type HomeModuleConfig } from '@/types/homeModule'

/**
 * 首页 - 电商完整版（结构级 UI/UX 升级）
 *
 * 首屏结构（从上到下）：
 * 1. [Header] 由 layout 渲染
 * 2. HeroCarousel（80~90vh 全宽）— 轮播即 Hero，无单独黑色背景；叠加层 HeroContent 固定
 * 3. 下方内容：今日特价 / 热门 / 新品 / 场景导购 / 平台保障（无第二屏轮播）
 */

function getModuleConfig(id: string): HomeModuleConfig | undefined {
  return DEFAULT_HOME_CONFIG.modules.find(m => m.id === id)
}

export default function Home() {
  const { isRefreshing } = useHomeRefresh()
  const buildCenterConfig = getModuleConfig('buildCenterHero')
  const todayDealsConfig = getModuleConfig('todayDeals')
  const hotProductsConfig = getModuleConfig('hotProducts')
  const newArrivalsConfig = getModuleConfig('newArrivals')
  const sceneGuideConfig = getModuleConfig('sceneGuide')
  const trustBadgesConfig = getModuleConfig('trustBadges')

  return (
    <>
      <main className="min-h-screen overflow-x-hidden bg-background page-enter">
        {/* 装机中心首屏主视觉区（Above the Fold） */}
        {/* HeroCarousel（轮播即 Hero，80~90vh 全宽）；下方直接是活动/商品区 */}
        <ModuleErrorBoundary moduleName="HomeSectionBuildCenterHero">
          <HomeSectionBuildCenterHero
            enabled={buildCenterConfig?.enabled ?? true}
            isRefreshing={isRefreshing}
          />
        </ModuleErrorBoundary>

        {/* 今日特价 */}
        <ModuleErrorBoundary moduleName="HomeSectionTodayDeals">
          <HomeSectionTodayDeals
            enabled={todayDealsConfig?.enabled}
            maxItems={todayDealsConfig?.maxItems || 6}
          />
        </ModuleErrorBoundary>

        {/* 热门推荐 / 编辑精选 */}
        <ModuleErrorBoundary moduleName="HomeSectionHotProducts">
          <HomeSectionHotProducts
            enabled={hotProductsConfig?.enabled}
            maxItems={hotProductsConfig?.maxItems || 4}
          />
        </ModuleErrorBoundary>

        {/* 新品上市 */}
        <ModuleErrorBoundary moduleName="HomeSectionNewArrivals">
          <HomeSectionNewArrivals
            enabled={newArrivalsConfig?.enabled}
            maxItems={newArrivalsConfig?.maxItems || 4}
          />
        </ModuleErrorBoundary>

        {/* 场景导购 */}
        <ModuleErrorBoundary moduleName="HomeSectionSceneGuide">
          <HomeSectionSceneGuide enabled={sceneGuideConfig?.enabled} />
        </ModuleErrorBoundary>

        {/* 平台保障 */}
        <ModuleErrorBoundary moduleName="HomeSectionTrustBadges">
          <HomeSectionTrustBadges enabled={trustBadgesConfig?.enabled} />
        </ModuleErrorBoundary>
      </main>

      <Footer />
    </>
  )
}
