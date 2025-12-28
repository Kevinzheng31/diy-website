'use client'

import { Part, PartType } from '@/data/parts'
import { getPartTypeName } from '@/types/buildConfig'
import { formatPriceUSD } from '@/utils/price'

interface PartSelectorProps {
  type: PartType
  selectedPart: Part | null
  availableParts: Part[]
  onSelect: (part: Part | null) => void
  isExpanded: boolean
  onToggleExpand: () => void
  onOpenDrawer: (type: PartType) => void
}

export default function PartSelector({
  type,
  selectedPart,
  availableParts,
  onSelect,
  isExpanded,
  onToggleExpand,
  onOpenDrawer
}: PartSelectorProps) {
  const typeName = getPartTypeName(type)

  const handleRemove = () => {
    onSelect(null)
  }

  const handleOpenDrawer = () => {
    onOpenDrawer(type)
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* 卡片头部 */}
      <button
        onClick={onToggleExpand}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <span className="text-blue-600 font-bold text-sm">{typeName}</span>
          </div>
          <div className="text-left">
            <h3 className="font-semibold text-gray-900">{typeName}</h3>
            {selectedPart ? (
              <p className="text-sm text-gray-600">{selectedPart.name}</p>
            ) : (
              <p className="text-sm text-gray-400">未选择</p>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-4">
          {selectedPart && (
            <span className="text-lg font-bold text-red-600">
              {formatPriceUSD(selectedPart.price)}
            </span>
          )}
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${
              isExpanded ? 'transform rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </button>

      {/* 展开内容 */}
      {isExpanded && (
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          {selectedPart ? (
            <div className="mb-4">
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold text-gray-900">{selectedPart.name}</h4>
                    <p className="text-sm text-gray-600">{selectedPart.brand}</p>
                  </div>
                  <span className="text-lg font-bold text-red-600">
                    {formatPriceUSD(selectedPart.price)}
                  </span>
                </div>
                <button
                  onClick={handleRemove}
                  className="text-sm text-red-600 hover:text-red-700 font-medium"
                >
                  移除
                </button>
              </div>
            </div>
          ) : null}

          {/* 配件选择按钮 */}
          <button
            onClick={handleOpenDrawer}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
            {selectedPart ? '更换配件' : '选择配件'}
          </button>
        </div>
      )}
    </div>
  )
}

