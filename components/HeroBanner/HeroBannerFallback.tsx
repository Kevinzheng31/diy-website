'use client'

import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

// HeroBanner Fallback 组件 - Dashboard 风格
// 当 API 失败或数据为空时显示静态 Banner
export default function HeroBannerFallback() {
  return (
    <section className="py-6 md:py-10 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="relative overflow-hidden">
          <div className="relative h-[320px] md:h-[400px] overflow-hidden">
            {/* 渐变背景 */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
              {/* 装饰图案：限制在容器内，避免撑爆布局 */}
              <div className="absolute inset-0 opacity-10 overflow-hidden pointer-events-none">
                <div className="absolute top-0 right-0 w-48 h-48 md:w-64 md:h-64 bg-white/20 rounded-full blur-3xl transform translate-x-1/4 -translate-y-1/4" />
                <div className="absolute bottom-0 left-0 w-40 h-40 md:w-48 md:h-48 bg-white/10 rounded-full blur-2xl transform -translate-x-1/4 translate-y-1/4" />
              </div>
              {/* 左侧渐变遮罩 */}
              <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/50 to-transparent" />
            </div>

            {/* 内容区域 */}
            <div className="relative z-10 h-full flex items-center">
              <div className="w-full md:w-1/2 p-6 md:p-10">
                {/* Badge */}
                <Badge variant="secondary" className="mb-4">
                  官方精选
                </Badge>
                
                {/* 主标题 */}
                <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 leading-tight">
                  PC&Peripherals
                </h1>
                
                {/* 描述 */}
                <p className="text-muted-foreground text-base md:text-lg mb-6">
                  精选优质硬件，打造你的理想电脑
                </p>
                
                {/* CTA Buttons */}
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="lg">
                    <Link href="/deals?from=hero">
                      查看特惠专区
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/build-center">
                      进入装机中心
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  )
}
