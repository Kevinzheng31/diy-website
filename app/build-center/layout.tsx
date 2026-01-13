import BuildCenterTabs from '@/components/build-center/BuildCenterTabs'

export default function BuildCenterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">装机中心</h1>
          <p className="text-gray-600">根据需求选择最适合你的电脑配置</p>
        </div>

        {/* Tab 切换 - 使用独立的 Client Component */}
        <BuildCenterTabs />

        {/* 内容区域 */}
        {children}
      </div>
    </div>
  )
}

