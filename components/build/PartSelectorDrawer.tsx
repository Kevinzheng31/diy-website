'use client'

import { Part, PartType } from '@/data/parts'
import { getPartTypeName } from '@/types/buildConfig'
import { formatPriceUSD } from '@/utils/price'

interface PartSelectorDrawerProps {
  open: boolean
  onClose: () => void
  partType: PartType
  selectedPartId: string | null
  availableParts: Part[]
  onSelect: (part: Part) => void
}

export default function PartSelectorDrawer({
  open,
  onClose,
  partType,
  selectedPartId,
  availableParts,
  onSelect
}: PartSelectorDrawerProps) {
  const typeName = getPartTypeName(partType)

  const handleSelect = (part: Part) => {
    onSelect(part)
    onClose()
  }

  // 获取配件的关键规格显示
  const getKeySpecs = (part: Part): string[] => {
    const specs: string[] = []
    
    switch (part.type) {
      case 'cpu':
        if (part.specs.socket) specs.push(`插槽: ${part.specs.socket}`)
        if (part.specs.tdp) specs.push(`TDP: ${part.specs.tdp}W`)
        break
      case 'gpu':
        if (part.specs.wattage) specs.push(`功耗: ${part.specs.wattage}W`)
        if (part.specs.length) specs.push(`长度: ${part.specs.length}mm`)
        break
      case 'motherboard':
        if (part.specs.formFactor) specs.push(`尺寸: ${part.specs.formFactor}`)
        if (part.specs.memoryType) specs.push(`内存: ${part.specs.memoryType}`)
        if (part.specs.socket) specs.push(`插槽: ${part.specs.socket}`)
        break
      case 'memory':
        if (part.specs.capacity) specs.push(`容量: ${part.specs.capacity}GB`)
        if (part.specs.speed) specs.push(`频率: ${part.specs.speed}MHz`)
        if (part.specs.type) specs.push(`类型: ${part.specs.type}`)
        break
      case 'storage':
        if (part.specs.capacityGB) {
          const capacity = part.specs.capacityGB >= 1000 
            ? `${(part.specs.capacityGB / 1000).toFixed(1)}TB` 
            : `${part.specs.capacityGB}GB`
          specs.push(`容量: ${capacity}`)
        }
        if (part.specs.interface) specs.push(`接口: ${part.specs.interface}`)
        break
      case 'psu':
        if (part.specs.wattage) specs.push(`功率: ${part.specs.wattage}W`)
        if (part.specs.efficiency) specs.push(`效率: ${part.specs.efficiency}`)
        break
      case 'case':
        if (part.specs.formFactor && Array.isArray(part.specs.formFactor)) {
          specs.push(`支持: ${part.specs.formFactor.join(', ')}`)
        }
        if (part.specs.maxGpuLength) specs.push(`显卡长度: ${part.specs.maxGpuLength}mm`)
        break
    }
    
    return specs
  }

  if (!open) return null

  return (
    <>
      {/* 遮罩层 */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 w-full sm:w-96 lg:w-[500px] bg-white shadow-xl z-50 overflow-y-auto">
        {/* 头部 */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">选择{typeName}</h2>
            <p className="text-sm text-gray-600 mt-1">共 {availableParts.length} 个选项</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 内容区域 */}
        <div className="p-6">
          {availableParts.length === 0 ? (
            <div className="text-center py-12">
              <svg
                className="w-16 h-16 mx-auto text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                />
              </svg>
              <p className="text-gray-600">暂无可用配件</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {availableParts.map((part) => {
                const isSelected = selectedPartId === part.id
                const keySpecs = getKeySpecs(part)

                return (
                  <div
                    key={part.id}
                    className={`bg-white border-2 rounded-lg overflow-hidden transition-all ${
                      isSelected
                        ? 'border-blue-500 shadow-md'
                        : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                    }`}
                  >
                    {/* 配件图片 */}
                    <div className="relative h-48 bg-gray-100">
                      {part.image ? (
                        <div
                          className="w-full h-full bg-cover bg-center"
                          style={{ backgroundImage: `url(${part.image})` }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="text-center">
                            <svg
                              className="w-16 h-16 mx-auto text-gray-400"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                              />
                            </svg>
                            <p className="text-xs text-gray-500 mt-2">暂无图片</p>
                          </div>
                        </div>
                      )}
                      {isSelected && (
                        <div className="absolute top-2 right-2 bg-blue-500 text-white px-2 py-1 rounded text-xs font-semibold">
                          已选择
                        </div>
                      )}
                    </div>

                    {/* 配件信息 */}
                    <div className="p-4">
                      {/* 名称和品牌 */}
                      <div className="mb-3">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">{part.name}</h3>
                        <p className="text-sm text-gray-600">{part.brand}</p>
                      </div>

                      {/* 关键规格 */}
                      {keySpecs.length > 0 && (
                        <div className="mb-3 space-y-1">
                          {keySpecs.map((spec, index) => (
                            <div key={index} className="flex items-center text-sm text-gray-600">
                              <svg
                                className="w-4 h-4 mr-2 text-gray-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                              {spec}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 价格和按钮 */}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                        <div>
                          <span className="text-2xl font-bold text-red-600">
                            {formatPriceUSD(part.price)}
                          </span>
                        </div>
                        <button
                          onClick={() => handleSelect(part)}
                          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                            isSelected
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          {isSelected ? '已选择' : '选择使用'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

