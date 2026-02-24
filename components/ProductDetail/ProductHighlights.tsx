'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ProductHighlightsProps {
  category: string
  features: string[]
  specs: { [key: string]: string }
}

// 根据商品分类生成适合/不适合人群的建议
function generateHighlights(category: string, features: string[], specs: { [key: string]: string }) {
  const categoryLower = category.toLowerCase()
  
  // 默认的适合/不适合人群
  let suitableFor = [
    '追求性价比的用户',
    '需要稳定性能的用户',
    '日常办公使用者'
  ]
  
  let notSuitableFor = [
    '追求极致发烧配置的用户',
    '预算非常有限的用户'
  ]
  
  // 根据分类调整建议
  if (categoryLower.includes('cpu') || categoryLower.includes('处理器')) {
    suitableFor = [
      '需要高效多任务处理的用户',
      '游戏玩家与内容创作者',
      '程序开发人员'
    ]
    notSuitableFor = [
      '仅需轻度办公的用户',
      '对功耗敏感的移动设备用户'
    ]
  } else if (categoryLower.includes('gpu') || categoryLower.includes('显卡')) {
    suitableFor = [
      '3A 游戏大作爱好者',
      '视频剪辑与 3D 渲染用户',
      'AI / 深度学习开发者'
    ]
    notSuitableFor = [
      '仅需文档办公的用户',
      '对噪音敏感的用户（高负载时）'
    ]
  } else if (categoryLower.includes('主板') || categoryLower.includes('motherboard')) {
    suitableFor = [
      '需要丰富扩展接口的用户',
      '装机爱好者',
      '追求稳定性的专业用户'
    ]
    notSuitableFor = [
      '追求小体积 ITX 机箱的用户',
      '预算极为有限的用户'
    ]
  } else if (categoryLower.includes('内存') || categoryLower.includes('memory') || categoryLower.includes('ram')) {
    suitableFor = [
      '多任务处理的重度用户',
      '视频编辑与大型游戏用户',
      '虚拟机运行需求用户'
    ]
    notSuitableFor = [
      '仅浏览网页的轻度用户',
      '老旧平台兼容性有限的用户'
    ]
  } else if (categoryLower.includes('ssd') || categoryLower.includes('硬盘') || categoryLower.includes('存储')) {
    suitableFor = [
      '追求系统快速启动的用户',
      '游戏与大型软件用户',
      '需要大容量存储的用户'
    ]
    notSuitableFor = [
      '仅需基础存储的用户',
      '对价格极为敏感的用户'
    ]
  } else if (categoryLower.includes('电源') || categoryLower.includes('psu') || categoryLower.includes('power')) {
    suitableFor = [
      '高功耗配置用户',
      '追求静音体验的用户',
      '长期稳定运行需求用户'
    ]
    notSuitableFor = [
      '低功耗入门配置用户',
      '预算非常紧张的用户'
    ]
  } else if (categoryLower.includes('机箱') || categoryLower.includes('case')) {
    suitableFor = [
      '注重散热与风道的用户',
      '喜欢 RGB 灯效的用户',
      '装机爱好者'
    ]
    notSuitableFor = [
      '桌面空间有限的用户',
      '追求极致便携的用户'
    ]
  } else if (categoryLower.includes('散热') || categoryLower.includes('cooler') || categoryLower.includes('cooling')) {
    suitableFor = [
      '高性能 CPU 用户',
      '超频爱好者',
      '追求静音的用户'
    ]
    notSuitableFor = [
      '低功耗 CPU 用户',
      '机箱空间受限的用户'
    ]
  }
  
  return { suitableFor, notSuitableFor }
}

export default function ProductHighlights({ category, features, specs }: ProductHighlightsProps) {
  const { suitableFor, notSuitableFor } = generateHighlights(category, features, specs)
  
  return (
    <Card className="bg-white">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold text-gray-900">
          选购指南
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 适合谁 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
              <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="font-medium text-gray-900">适合以下用户</span>
          </div>
          <ul className="space-y-2 pl-8">
            {suitableFor.map((item, index) => (
              <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-green-500 mt-1">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        
        {/* 不适合谁 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center">
              <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <span className="font-medium text-gray-900">可能不适合</span>
          </div>
          <ul className="space-y-2 pl-8">
            {notSuitableFor.map((item, index) => (
              <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-orange-500 mt-1">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
