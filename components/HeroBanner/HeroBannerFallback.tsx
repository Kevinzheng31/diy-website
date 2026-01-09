// HeroBanner Fallback 组件
// 当 API 失败或数据为空时显示静态 Banner
import Link from 'next/link'

export default function HeroBannerFallback() {
  return (
    <div className="relative w-full overflow-hidden h-[50vh] md:h-[70vh] min-h-[480px] max-h-[720px] bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
      {/* 背景装饰 */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyMCIvPjwvZz48L2c+PC9zdmc+')] opacity-20" />
      </div>

      {/* 内容区域 */}
      <div className="relative z-10 h-full flex items-center">
        <div className="w-full h-full flex items-center md:justify-start justify-center">
          {/* 移动端内容 */}
          <div className="md:hidden w-full max-w-[480px] mx-auto px-4 text-center">
            <h2 
              className="font-bold text-white mb-4"
              style={{
                fontSize: 'clamp(36px, 4vw, 48px)',
                fontWeight: 700
              }}
            >
              专业的电脑 DIY 平台
            </h2>
            <p 
              className="text-gray-100 mb-8"
              style={{
                fontSize: 'clamp(16px, 1.8vw, 18px)',
                opacity: 0.9
              }}
            >
              精选优质硬件，打造你的理想电脑
            </p>
            <Link
              href="/products"
              className="inline-block px-8 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-gray-100 transition-colors shadow-lg hover:shadow-xl"
            >
              浏览商品
            </Link>
          </div>

          {/* 桌面端内容 */}
          <div 
            className="hidden md:block max-w-[480px] text-left"
            style={{
              paddingLeft: 'clamp(24px, 6vw, 96px)'
            }}
          >
            <h2 
              className="font-bold text-white mb-4"
              style={{
                fontSize: 'clamp(36px, 4vw, 48px)',
                fontWeight: 700
              }}
            >
              专业的电脑 DIY 平台
            </h2>
            <p 
              className="text-gray-100 mb-8"
              style={{
                fontSize: 'clamp(16px, 1.8vw, 18px)',
                opacity: 0.9
              }}
            >
              精选优质硬件，打造你的理想电脑
            </p>
            <Link
              href="/products"
              className="inline-block px-8 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-gray-100 transition-colors shadow-lg hover:shadow-xl"
            >
              浏览商品
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

