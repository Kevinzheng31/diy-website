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
  useEffect(() => {
    try {
      const stored = localStorage.getItem(WISHLIST_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setWishlist(parsed)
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
  const toggleFavorite = useCallback(
    (productId: number | string) => {
      const id = String(productId)
      setWishlist((prev) => {
        let newWishlist: string[]
        let isAdded: boolean
        
        if (prev.includes(id)) {
          // 取消收藏
          newWishlist = prev.filter((item) => item !== id)
          isAdded = false
        } else {
          // 添加收藏
          newWishlist = [...prev, id]
          isAdded = true
        }

        // 保存到 localStorage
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

