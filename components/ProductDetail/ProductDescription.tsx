'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ProductDescriptionProps {
  description: string
  features: string[]
}

export default function ProductDescription({ description, features }: ProductDescriptionProps) {
  const hasContent = description && description !== '暂无描述'
  const hasFeatures = features && features.length > 0
  
  if (!hasContent && !hasFeatures) {
    return null
  }

  return (
    <Card className="bg-white">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
          </svg>
          产品详情
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 产品描述 */}
        {hasContent && (
          <div>
            <h3 className="text-base font-semibold text-gray-800 mb-3">产品介绍</h3>
            <p className="text-gray-600 leading-relaxed text-sm">
              {description}
            </p>
          </div>
        )}
        
        {/* 产品特性 */}
        {hasFeatures && (
          <div>
            <h3 className="text-base font-semibold text-gray-800 mb-3">产品特性</h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {features.map((feature, index) => (
                <li key={index} className="flex items-start gap-2">
                  <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg className="w-3 h-3 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-sm text-gray-700">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 使用注意事项 */}
        <div className="pt-4 border-t border-gray-100">
          <h3 className="text-base font-semibold text-gray-800 mb-3">温馨提示</h3>
          <ul className="space-y-2 text-sm text-gray-500">
            <li className="flex items-start gap-2">
              <span className="text-gray-400">•</span>
              <span>请在收到商品后及时检查外观和配件是否完整</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-gray-400">•</span>
              <span>安装前请仔细阅读产品说明书，确保正确安装</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-gray-400">•</span>
              <span>如有任何问题，请及时联系客服获取帮助</span>
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
