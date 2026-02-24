import { Separator } from '@/components/ui/separator'
import BuildCenterTabs from '@/components/build-center/BuildCenterTabs'

export default function BuildCenterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* 页面标题 */}
        <div className="space-y-1 mb-6">
          <h1 className="text-3xl font-bold tracking-tight">装机中心</h1>
          <p className="text-muted-foreground">
            根据需求选择最适合你的电脑配置
          </p>
        </div>

        <Separator className="mb-6" />

        {/* Tab 切换 */}
        <BuildCenterTabs />

        {/* 内容区域 */}
        {children}
      </div>
    </div>
  )
}
