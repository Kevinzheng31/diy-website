import HeroBanner from '@/components/HeroBanner'
import CategoryNavigation from '@/components/CategoryNavigation'
import FeaturedProducts from '@/components/FeaturedProducts'
import PCBuildRecommendations from '@/components/PCBuildRecommendations'
import ShoppingProcess from '@/components/ShoppingProcess'
import Footer from '@/components/Footer'

export default function Home() {
  return (
    <>
      <main>
        {/* 轮播横幅区 */}
        <HeroBanner />
        
        {/* 产品分类导航 */}
        <CategoryNavigation />
        
        {/* 热门推荐产品 */}
        <FeaturedProducts />
        
        {/* 装机配置推荐 */}
        <PCBuildRecommendations />
        
        {/* 购物流程说明 */}
        <ShoppingProcess />
      </main>
      
      {/* 页脚 */}
      <Footer />
    </>
  )
}

