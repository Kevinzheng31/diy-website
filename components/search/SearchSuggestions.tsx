'use client'

import { useRef, useEffect } from 'react'

interface SearchSuggestionsProps {
  isOpen: boolean
  onClose: () => void
  onSelectSuggestion: (keyword: string) => void
  onOpenFilter?: () => void
}

// 推荐搜索词
const RECOMMENDED_KEYWORDS = ['RTX 5090', 'AMD 9800X3D', '水冷散热器', 'ATX 机箱']

// 热搜列表
const HOT_SEARCHES = ['Ultra 9 主机', '白色主机配置', '电竞显示器', '高端显卡']

export default function SearchSuggestions({
  isOpen,
  onClose,
  onSelectSuggestion,
  onOpenFilter
}: SearchSuggestionsProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  // 点击外部关闭面板
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      // 检查点击是否在面板外部
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        // 检查是否点击了搜索输入框（如果是，不关闭，因为用户可能想继续输入）
        const target = event.target as HTMLElement
        if (target.tagName === 'INPUT' && target.getAttribute('type') === 'text') {
          return
        }
        onClose()
      }
    }

    // 延迟绑定，避免立即触发
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside)
    }, 100)

    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      ref={panelRef}
      className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl z-50 overflow-hidden"
    >
      <div className="flex">
        {/* 左侧：推荐搜索词和热搜列表 */}
        <div className="flex-1 p-4 border-r border-gray-200">
          {/* 推荐搜索词 */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">推荐搜索</h3>
            <div className="flex flex-wrap gap-2">
              {RECOMMENDED_KEYWORDS.map((keyword, index) => (
                <button
                  key={index}
                  onClick={() => onSelectSuggestion(keyword)}
                  className="px-3 py-1.5 text-sm text-gray-700 bg-gray-50 hover:bg-blue-50 hover:text-blue-600 rounded-md transition-colors border border-gray-200 hover:border-blue-300"
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>

          {/* 热搜列表 */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">热搜</h3>
            <ul className="space-y-1">
              {HOT_SEARCHES.map((keyword, index) => (
                <li key={index}>
                  <button
                    onClick={() => onSelectSuggestion(keyword)}
                    className="w-full flex items-center gap-2 px-2 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors text-left group"
                  >
                    <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-xs font-bold text-red-500 bg-red-50 rounded group-hover:bg-red-100">
                      {index + 1}
                    </span>
                    <span className="flex-1 group-hover:text-blue-600">{keyword}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 右侧：高级筛选按钮 */}
        {onOpenFilter && (
          <div className="w-48 p-4 bg-gray-50 border-l border-gray-200 flex items-center justify-center">
            <button
              onClick={onOpenFilter}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium"
            >
              <span className="text-lg">🎛</span>
              <span>高级筛选</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

