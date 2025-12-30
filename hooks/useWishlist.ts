'use client'

import { useState, useEffect, useCallback } from 'react'

const WISHLIST_STORAGE_KEY = 'diy-website-wishlist'

// 动态导入 useToast，避免循环依赖
let toastContext: { showToast: (message: string, type?: 'success' | 'info' | 'error') => void } | null = null

export function setWishlistToastContext(context: { showToast: (message: string, type?: 'success' | 'info' | 'error') => void }) {
  toastContext = context
}

/**
 * 收藏功能 Hook
 */
export function useWishlist() {
  const [wishlist, setWishlist] = useState<string[]>([])
  const [isHydrated, setIsHydrated] = useState(false)

  // 初始化：从 localStorage 读取收藏列表
  // 统一将所有ID转换为string格式，兼容旧数据（可能是number或string混合）
  useEffect(() => {
    try {
      const stored = localStorage.getItem(WISHLIST_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          // 统一转换为string，使用Set去重
          const normalizedIds = Array.from(new Set(parsed.map(String)))
          setWishlist(normalizedIds)
          // 如果数据被规范化了（格式变化），保存回去确保一致性
          if (normalizedIds.length !== parsed.length || 
              parsed.some((id: any, i: number) => String(id) !== normalizedIds[i])) {
            localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(normalizedIds))
          }
        }
      }
    } catch (error) {
      console.error('Failed to load wishlist:', error)
    } finally {
      setIsHydrated(true)
    }
  }, [])

  // 获取收藏列表
  const getWishlist = useCallback((): string[] => {
    return wishlist
  }, [wishlist])

  // 检查商品是否已收藏
  const isFavorite = useCallback(
    (productId: number | string): boolean => {
      const id = String(productId)
      return wishlist.includes(id)
    },
    [wishlist]
  )

  // 切换收藏状态
  // 统一使用string格式存储，使用Set去重
  const toggleFavorite = useCallback(
    (productId: number | string) => {
      const id = String(productId)
      setWishlist((prev) => {
        let newWishlist: string[]
        let isAdded: boolean
        
        // 使用Set去重，确保所有ID都是string格式
        const wishlistSet = new Set(prev.map(String))
        
        if (wishlistSet.has(id)) {
          // 取消收藏
          wishlistSet.delete(id)
          isAdded = false
        } else {
          // 添加收藏
          wishlistSet.add(id)
          isAdded = true
        }
        
        // 转换为数组（已经是string格式）
        newWishlist = Array.from(wishlistSet)

        // 保存到 localStorage（统一为string数组）
        try {
          localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(newWishlist))
        } catch (error) {
          console.error('Failed to save wishlist:', error)
        }

        // 显示 toast（统一在 hook 内部处理）
        if (toastContext) {
          if (isAdded) {
            toastContext.showToast('已加入收藏', 'success')
          } else {
            toastContext.showToast('已从收藏中移除', 'info')
          }
        }

        return newWishlist
      })
    },
    []
  )

  return {
    wishlist,
    isHydrated,
    getWishlist,
    isFavorite,
    toggleFavorite
  }
}

