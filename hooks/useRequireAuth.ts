// 登录校验 Hook
// 用于在需要登录的操作前检查用户登录状态

import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/store/authStore'

/**
 * 登录校验 Hook
 * 如果用户未登录，会跳转到登录页并记录当前页面 URL
 * 登录成功后会自动返回原页面
 * 
 * @returns 返回一个函数，用于包装需要登录的操作
 * 
 * @example
 * const requireAuth = useRequireAuth()
 * 
 * const handleAddToCart = () => {
 *   requireAuth(() => {
 *     addToCart(productId)
 *   })
 * }
 */
export function useRequireAuth() {
  const router = useRouter()
  const pathname = usePathname()
  const { currentUser, isHydrated } = useAuth()

  /**
   * 执行需要登录的操作
   * 如果未登录，跳转到登录页并记录当前 URL
   * 如果已登录，执行回调函数
   */
  const requireAuth = (callback: () => void) => {
    // 如果还未加载完成，等待
    if (!isHydrated) {
      return
    }

    // 如果未登录，跳转到登录页
    if (!currentUser) {
      // 记录当前页面 URL，登录成功后返回
      const redirectUrl = encodeURIComponent(pathname)
      router.push(`/login?redirect=${redirectUrl}`)
      return
    }

    // 已登录，执行回调
    callback()
  }

  return requireAuth
}

