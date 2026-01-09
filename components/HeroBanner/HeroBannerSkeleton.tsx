// HeroBanner Skeleton 组件
// 用于首次加载时显示骨架屏
export default function HeroBannerSkeleton() {
  return (
    <div className="relative w-full overflow-hidden h-[50vh] md:h-[70vh] min-h-[480px] max-h-[720px] bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 animate-pulse">
      {/* 背景渐变 */}
      <div className="absolute inset-0 bg-gradient-to-r from-gray-300/50 via-gray-400/50 to-gray-300/50" />
      
      {/* 内容区域骨架 */}
      <div className="relative z-10 h-full flex items-center">
        <div className="w-full h-full flex items-center md:justify-start justify-center">
          {/* 移动端骨架 */}
          <div className="md:hidden w-full max-w-[480px] mx-auto px-4 text-center space-y-4">
            <div className="h-12 bg-white/30 rounded-lg w-3/4 mx-auto" />
            <div className="h-6 bg-white/20 rounded-lg w-2/3 mx-auto" />
            <div className="h-12 bg-white/30 rounded-lg w-32 mx-auto" />
          </div>
          
          {/* 桌面端骨架 */}
          <div 
            className="hidden md:block max-w-[480px] text-left space-y-4"
            style={{
              paddingLeft: 'clamp(24px, 6vw, 96px)'
            }}
          >
            <div className="h-12 bg-white/30 rounded-lg w-3/4" />
            <div className="h-6 bg-white/20 rounded-lg w-2/3" />
            <div className="h-12 bg-white/30 rounded-lg w-32" />
          </div>
        </div>
      </div>
    </div>
  )
}

