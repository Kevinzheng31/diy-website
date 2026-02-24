'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

// 购物流程步骤数据
const steps = [
  {
    number: 1,
    title: '浏览与选择',
    description: '浏览丰富的硬件产品，根据需求选择',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    )
  },
  {
    number: 2,
    title: '加入购物车',
    description: '将心仪的产品加入购物车管理',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    )
  },
  {
    number: 3,
    title: '填写信息',
    description: '确认商品，填写收货地址',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    )
  },
  {
    number: 4,
    title: '提交订单',
    description: '确认信息，完成购买',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    )
  },
  {
    number: 5,
    title: '售后服务',
    description: '查看订单，享受完善售后',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    )
  }
]

export default function ShoppingProcess() {
  return (
    <section className="py-12 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl">购物流程</CardTitle>
            <CardDescription>简单五步，轻松完成购物</CardDescription>
          </CardHeader>
          <CardContent>
            {/* 流程步骤 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {steps.map((step, index) => (
                <div
                  key={step.number}
                  className="relative flex flex-col items-center text-center p-5 rounded-xl bg-background border hover:shadow-md hover:border-primary/50 transition-all"
                >
                  {/* 步骤编号和图标 */}
                  <div className="relative w-14 h-14 bg-primary text-primary-foreground rounded-full flex items-center justify-center mb-4 shadow-md">
                    {step.icon}
                    {/* 步骤编号 */}
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-background text-primary rounded-full flex items-center justify-center text-xs font-bold border-2 border-primary">
                      {step.number}
                    </div>
                  </div>

                  {/* 步骤标题 */}
                  <h3 className="font-semibold text-foreground mb-2">
                    {step.title}
                  </h3>

                  {/* 步骤描述 */}
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>

                  {/* 连接线（桌面端，最后一个不显示） */}
                  {index < steps.length - 1 && (
                    <div className="hidden lg:block absolute top-1/2 -right-2 w-4 h-0.5 bg-border transform -translate-y-1/2 z-0">
                      <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-0 h-0 border-l-4 border-l-border border-t-2 border-t-transparent border-b-2 border-b-transparent" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
