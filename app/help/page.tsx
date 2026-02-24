export const metadata = {
  title: '帮助中心 - PC&Peripherals',
  description: '常见问题解答和帮助文档'
}

const faqs = [
  {
    id: 1,
    question: '如何下单购买？',
    answer: '您可以在产品页面选择商品加入购物车，或在装机中心自定义配置后点击"立即购买"。确认订单信息后完成支付即可。'
  },
  {
    id: 2,
    question: '支持哪些支付方式？',
    answer: '目前支持在线支付，具体支付方式请在下单时查看。'
  },
  {
    id: 3,
    question: '如何查看订单状态？',
    answer: '登录后，点击导航栏"我的订单"即可查看所有订单的详细信息和状态。'
  },
  {
    id: 4,
    question: '装机配置如何选择？',
    answer: '您可以在"装机中心"选择推荐整机配置，或使用"自定义装机"功能根据需求自行搭配配件。系统会自动检查兼容性。'
  },
  {
    id: 5,
    question: '商品有质量问题怎么办？',
    answer: '我们提供7天无理由退货服务。如遇质量问题，请联系客服处理。'
  },
  {
    id: 6,
    question: '如何联系客服？',
    answer: '您可以通过网站底部的联系方式或在线客服功能联系我们，客服工作时间为周一至周五 9:00-18:00。'
  }
]

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* 页面标题 */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">帮助中心</h1>
            <p className="text-gray-600">常见问题解答</p>
          </div>

          {/* FAQ 列表 */}
          <div className="space-y-4">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {faq.question}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>

          {/* 联系支持 */}
          <div className="mt-8 bg-blue-50 rounded-lg border border-blue-200 p-6 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              需要更多帮助？
            </h2>
            <p className="text-gray-600 mb-4">
              如果以上问题无法解决您的疑问，请联系我们的客服团队
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="mailto:support@diy-platform.com"
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                发送邮件
              </a>
              <a
                href="tel:400-123-4567"
                className="px-6 py-2 bg-white text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors font-semibold"
              >
                电话咨询
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

