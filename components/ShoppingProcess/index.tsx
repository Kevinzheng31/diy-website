'use client'

// 购物流程步骤数据
const steps = [
  {
    number: 1,
    title: '浏览与选择产品',
    description: '浏览丰富的硬件产品，根据需求选择合适的产品',
    icon: '🛍️'
  },
  {
    number: 2,
    title: '加入购物车',
    description: '将心仪的产品加入购物车，随时查看和管理',
    icon: '🛒'
  },
  {
    number: 3,
    title: '填写订单信息',
    description: '确认购物车商品，填写收货地址和联系方式',
    icon: '📝'
  },
  {
    number: 4,
    title: '提交订单',
    description: '确认订单信息，提交订单完成购买',
    icon: '✅'
  },
  {
    number: 5,
    title: '查看订单与售后',
    description: '在订单中心查看订单状态，享受完善的售后服务',
    icon: '📦'
  }
]

export default function ShoppingProcess() {
  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        {/* 标题 */}
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">🛒 购物流程</h2>
          <p className="text-gray-600">简单五步，轻松完成购物</p>
        </div>

        {/* 流程步骤 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className="relative flex flex-col items-center text-center p-6 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
            >
              {/* 步骤编号和图标 */}
              <div className="relative w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-full flex items-center justify-center text-2xl font-bold mb-4 shadow-lg">
                {step.icon}
                {/* 步骤编号（小字） */}
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold border-2 border-white">
                  {step.number}
                </div>
              </div>

              {/* 步骤标题 */}
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {step.title}
              </h3>

              {/* 步骤描述 */}
              <p className="text-sm text-gray-600 leading-relaxed">
                {step.description}
              </p>

              {/* 连接线（桌面端，最后一个不显示） */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-3 w-6 h-0.5 bg-blue-300 transform -translate-y-1/2 z-0">
                  <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-0 h-0 border-l-4 border-l-blue-300 border-t-2 border-t-transparent border-b-2 border-b-transparent" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

