'use client'

import { Card } from '@/components/ui/card'

// HeroBanner Skeleton - Dashboard 风格
export default function HeroBannerSkeleton() {
  return (
    <section className="py-6 md:py-10 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="relative overflow-hidden animate-pulse">
          <div className="relative h-[320px] md:h-[400px] bg-muted">
            {/* 内容骨架 */}
            <div className="relative z-10 h-full flex items-center">
              <div className="w-full md:w-1/2 p-6 md:p-10">
                {/* Badge 骨架 */}
                <div className="h-6 w-20 bg-muted-foreground/20 rounded-md mb-4" />
                
                {/* 标题骨架 */}
                <div className="h-10 w-3/4 bg-muted-foreground/20 rounded-md mb-4" />
                
                {/* 描述骨架 */}
                <div className="h-6 w-full bg-muted-foreground/20 rounded-md mb-2" />
                <div className="h-6 w-2/3 bg-muted-foreground/20 rounded-md mb-6" />
                
                {/* Button 骨架 */}
                <div className="h-11 w-32 bg-muted-foreground/20 rounded-md" />
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  )
}
