'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatSpecs } from '@/utils/specsFormat'

interface ProductSpecsProps {
  specs: { [key: string]: string } | Record<string, unknown>
  typeCode?: string // 商品类型代码，用于更好的格式化
}

export default function ProductSpecs({ specs, typeCode }: ProductSpecsProps) {
  // 使用工具函数格式化 specs
  const formattedSpecs = formatSpecs(specs as Record<string, unknown>)
  
  if (formattedSpecs.length === 0) {
    return null
  }

  return (
    <Card className="bg-white">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          完整规格
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-lg border border-gray-100">
          <table className="w-full">
            <tbody>
              {formattedSpecs.map((spec, index) => (
                <tr 
                  key={spec.key} 
                  className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}
                >
                  <td className="px-4 py-3 text-sm font-medium text-gray-600 w-1/3 border-r border-gray-100">
                    {spec.label}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {spec.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
