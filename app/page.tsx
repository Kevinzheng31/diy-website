'use client'

import { useEffect } from 'react'
import HeroBanner from '@/components/HeroBanner'
import CategoryNavigation from '@/components/CategoryNavigation'
import FeaturedProducts from '@/components/FeaturedProducts'
import HotProducts from '@/components/HotProducts'
import NewProducts from '@/components/NewProducts'
import PCBuildRecommendations from '@/components/PCBuildRecommendations'
import ShoppingProcess from '@/components/ShoppingProcess'
import Footer from '@/components/Footer'
import { ModuleErrorBoundary } from '@/components/ErrorBoundary/ModuleErrorBoundary'

export default function Home() {
  useEffect(() => {
    console.log('HOME PAGE LOADING FIXED')
  }, [])

  return (
    <>
      <main>
        {/* 轮播横幅区 - 使用 Error Boundary 包裹，防止崩溃影响整页 */}
        <ModuleErrorBoundary moduleName="HeroBanner">
          <HeroBanner />
        </ModuleErrorBoundary>
        
        {/* 产品分类导航 */}
        <ModuleErrorBoundary moduleName="CategoryNavigation">
          <CategoryNavigation />
        </ModuleErrorBoundary>
        
        {/* 热门推荐产品 */}
        <ModuleErrorBoundary moduleName="FeaturedProducts">
          <FeaturedProducts />
        </ModuleErrorBoundary>
        
        {/* 热销产品 */}
        <ModuleErrorBoundary moduleName="HotProducts">
          <HotProducts />
        </ModuleErrorBoundary>
        
        {/* 新品上市 */}
        <ModuleErrorBoundary moduleName="NewProducts">
          <NewProducts />
        </ModuleErrorBoundary>
        
        {/* 装机配置推荐 */}
        <ModuleErrorBoundary moduleName="PCBuildRecommendations">
          <PCBuildRecommendations />
        </ModuleErrorBoundary>
        
        {/* 购物流程说明 */}
        <ModuleErrorBoundary moduleName="ShoppingProcess">
          <ShoppingProcess />
        </ModuleErrorBoundary>
      </main>
      
      {/* 页脚 */}
      <Footer />
    </>
  )
}

