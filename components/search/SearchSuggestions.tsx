'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/components/i18n/LanguageProvider'
import { withLanguageQuery } from '@/utils/i18n/common'

interface SearchSuggestionsProps {
  isOpen: boolean
  onClose: () => void
  onSelectSuggestion: (keyword: string) => void
}

// localStorage key
const RECENT_SEARCHES_KEY = 'recent_searches'
const MAX_RECENT_SEARCHES = 8

/**
 * 获取最近搜索记录
 */
function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY)
    if (!stored) return []
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * 保存搜索记录
 */
export function saveRecentSearch(keyword: string): void {
  if (typeof window === 'undefined' || !keyword.trim()) return
  try {
    const searches = getRecentSearches()
    // 去重：移除已存在的相同关键词
    const filtered = searches.filter(s => s !== keyword.trim())
    // 添加到最前面
    const updated = [keyword.trim(), ...filtered].slice(0, MAX_RECENT_SEARCHES)
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
  } catch {
    // 静默失败
  }
}

/**
 * 清空搜索记录
 */
function clearRecentSearches(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY)
  } catch {
    // 静默失败
  }
}

/**
 * 从产品名称中随机抽取关键词
 */
function getRandomKeywords(productNames: string[], count: number): string[] {
  if (productNames.length === 0) return []
  
  // Fisher-Yates 洗牌算法
  const shuffled = [...productNames]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  
  return shuffled.slice(0, Math.min(count, shuffled.length))
}

export default function SearchSuggestions({
  isOpen,
  onClose,
  onSelectSuggestion,
}: SearchSuggestionsProps) {
  const { language } = useI18n()
  const panelRef = useRef<HTMLDivElement>(null)
  const [recommendedKeywords, setRecommendedKeywords] = useState<string[]>([])
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // 加载推荐关键词（每次打开时重新随机）
  const loadRecommendedKeywords = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await fetch(withLanguageQuery('/api/products?limit=50', language), { cache: 'no-store' })
      const result = await response.json()
      
      if (result.data && Array.isArray(result.data)) {
        // 从产品名称中提取关键词（上架：is_active 非 false，兼容 NULL）
        const productNames = result.data
          .filter((p: { is_active?: boolean; name?: string }) => p.is_active !== false && p.name)
          .map((p: { name: string }) => p.name)
        
        // 随机抽取 4-6 个
        const count = Math.floor(Math.random() * 3) + 4 // 4, 5, 或 6
        const randomKeywords = getRandomKeywords(productNames, count)
        setRecommendedKeywords(randomKeywords)
      }
    } catch (error) {
      console.error('加载推荐搜索失败:', error)
      setRecommendedKeywords([])
    } finally {
      setIsLoading(false)
    }
  }, [language])

  // 加载最近搜索
  const loadRecentSearches = useCallback(() => {
    setRecentSearches(getRecentSearches())
  }, [])

  // 清空最近搜索
  const handleClearRecentSearches = useCallback(() => {
    clearRecentSearches()
    setRecentSearches([])
  }, [])

  // 每次打开面板时重新加载
  useEffect(() => {
    if (isOpen) {
      loadRecommendedKeywords()
      loadRecentSearches()
    }
  }, [isOpen, loadRecommendedKeywords, loadRecentSearches])

  // 点击外部关闭面板
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        const target = event.target as HTMLElement
        // 不关闭如果点击的是搜索输入框
        if (target.tagName === 'INPUT' && (target.getAttribute('type') === 'text' || target.getAttribute('type') === 'search')) {
          return
        }
        onClose()
      }
    }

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
      className="absolute top-full left-0 right-0 mt-2 bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden"
    >
      <div className="p-4 space-y-5">
        {/* 推荐搜索 */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-2.5">
            你可以试试这些
          </h3>
          {isLoading ? (
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div 
                  key={i}
                  className="h-8 w-20 bg-muted rounded-full animate-pulse"
                />
              ))}
            </div>
          ) : recommendedKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {recommendedKeywords.map((keyword, index) => (
                <button
                  key={index}
                  onClick={() => onSelectSuggestion(keyword)}
                  className="px-3 py-1.5 text-sm text-foreground bg-muted hover:bg-accent rounded-full transition-colors border border-transparent hover:border-border"
                >
                  {keyword}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">暂无推荐</p>
          )}
        </div>

        {/* 最近搜索 */}
        {recentSearches.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-medium text-muted-foreground">
                最近搜索
              </h3>
              <Button
                variant="ghost"
                size="sm"
                className="h-auto py-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={handleClearRecentSearches}
              >
                清空记录
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((keyword, index) => (
                <button
                  key={index}
                  onClick={() => onSelectSuggestion(keyword)}
                  className="group flex items-center gap-1.5 px-3 py-1.5 text-sm text-foreground bg-muted/50 hover:bg-accent rounded-full transition-colors"
                >
                  <svg 
                    className="h-3.5 w-3.5 text-muted-foreground" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" 
                    />
                  </svg>
                  <span>{keyword}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
