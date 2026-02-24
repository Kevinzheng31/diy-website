import type { Metadata } from 'next'
import AiBuildInputForm from '@/components/ai-build/AiBuildInputForm'

export const metadata: Metadata = {
  title: 'BI Engine 装机决策 - PC&Peripherals',
  description: '根据需求边界推演最优的装机配置路径',
}

export default function AiBuildPage() {
  return (
    <div className="min-h-screen bg-muted/30">
      <div className="container mx-auto px-4 py-10 sm:py-14 lg:py-16">
        <div className="mx-auto w-full max-w-6xl space-y-10">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
              自由度优先 · 方案可反复调整
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight">
              装机方案决策，不被模板定义
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              由你定义需求，由 BI Engine 推演最优配置路径。<span className="text-foreground">从需求出发，而不是从库存出发。</span>
            </p>
          </div>

          {/* 输入区（Client 子组件） */}
          <AiBuildInputForm />
        </div>
      </div>
    </div>
  )
}
