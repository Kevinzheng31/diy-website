'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

interface ProtectedLayoutProps {
  children: React.ReactNode
}

// NEW: 后台无操作超时时间（30分钟）
const ADMIN_IDLE_TIMEOUT = 30 * 60 * 1000 // 30 分钟

export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const router = useRouter()
  const [isChecking, setIsChecking] = useState(true)
  const [hasPermission, setHasPermission] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    async function checkAdminPermission() {
      try {
        // NEW: sessionStorage 后台会话保护 - 先检查后台会话标记
        // sessionStorage 在标签页关闭时会自动清空，确保关闭标签页后必须重新验证
        if (typeof window !== 'undefined') {
          const adminVerified = sessionStorage.getItem('adminVerified')
          const adminVerifiedAt = sessionStorage.getItem('adminVerifiedAt')
          
          // 如果后台会话标记不存在，直接跳转
          if (!adminVerified) {
            console.log('Admin session not verified, redirecting to login')
            router.push('/admin/login')
            return
          }

          // 如果时间戳不存在，视为已过期
          if (!adminVerifiedAt) {
            console.log('Admin session timestamp missing, clearing session')
            sessionStorage.removeItem('adminVerified')
            sessionStorage.removeItem('adminVerifiedAt')
            router.push('/admin/login')
            return
          }

          // 检查是否超过无操作超时时间
          const lastActiveTime = parseInt(adminVerifiedAt, 10)
          const now = Date.now()
          const idleTime = now - lastActiveTime

          if (isNaN(lastActiveTime) || idleTime >= ADMIN_IDLE_TIMEOUT) {
            console.log('Admin session expired due to idle timeout')
            sessionStorage.removeItem('adminVerified')
            sessionStorage.removeItem('adminVerifiedAt')
            router.push('/admin/login')
            return
          }
        }

        // 检查是否已登录
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          console.error('Session error:', sessionError)
          router.push('/admin/login')
          return
        }

        if (!session || !session.user) {
          console.log('No session found')
          router.push('/admin/login')
          return
        }

        const userId = session.user.id
        console.log('Checking admin permission for user:', userId)

        // 已登录，检查 profiles.is_admin 字段
        // 注意：使用 .maybeSingle() 而不是 .single()，避免查询不到数据时报错
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', userId)
          .maybeSingle()

        // 详细记录查询结果
        console.log('Profile query result:', { profile, profileError, userId })

        if (profileError) {
          console.error('Failed to fetch profile:', profileError)
          // 如果是 RLS 策略错误或其他数据库错误，显示详细错误
          if (profileError.code === 'PGRST301' || profileError.code === '42501') {
            console.error('RLS policy error - user may not have permission to read profiles table')
          }
          router.push('/admin/login')
          return
        }

        // 检查 profile 是否存在
        if (!profile) {
          console.log('Profile not found for user:', userId)
          router.push('/admin/login')
          return
        }

        // 检查 is_admin 字段（必须是严格的 true）
        if (profile.is_admin === true) {
          // NEW: sessionStorage 后台会话保护 - 权限验证成功后确保标记和时间戳存在
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('adminVerified', 'true')
            sessionStorage.setItem('adminVerifiedAt', Date.now().toString())
          }
          console.log('Admin permission granted')
          setHasPermission(true)
        } else {
          console.log('Admin permission denied. is_admin value:', profile.is_admin)
          router.push('/admin/login')
          return
        }
      } catch (error) {
        console.error('Error checking admin permission:', error)
        router.push('/admin/login')
      } finally {
        setIsChecking(false)
      }
    }

    checkAdminPermission()
  }, [router])

  // NEW: 后台无操作超时检测 - 监听用户活动并定期检查超时
  useEffect(() => {
    // 只在有权限后才启动活动监听和超时检测
    if (!hasPermission || typeof window === 'undefined') {
      return
    }

    // 更新最后活动时间的函数
    const updateLastActiveTime = () => {
      sessionStorage.setItem('adminVerifiedAt', Date.now().toString())
    }

    // 监听用户活动事件
    const events = ['click', 'keydown', 'mousemove', 'scroll', 'touchstart']
    
    events.forEach((eventName) => {
      window.addEventListener(eventName, updateLastActiveTime, { passive: true })
    })

    // 定期检查是否超时（每30秒检查一次）
    intervalRef.current = setInterval(() => {
      const adminVerified = sessionStorage.getItem('adminVerified')
      const adminVerifiedAt = sessionStorage.getItem('adminVerifiedAt')

      // 如果标记不存在，说明已被清除（可能是其他标签页操作），无需处理
      if (!adminVerified || !adminVerifiedAt) {
        return
      }

      const lastActiveTime = parseInt(adminVerifiedAt, 10)
      const now = Date.now()
      const idleTime = now - lastActiveTime

      // 检查是否超过无操作超时时间
      if (isNaN(lastActiveTime) || idleTime >= ADMIN_IDLE_TIMEOUT) {
        console.log('Admin session expired due to idle timeout, clearing session')
        sessionStorage.removeItem('adminVerified')
        sessionStorage.removeItem('adminVerifiedAt')
        router.push('/admin/login')
      }
    }, 30 * 1000) // 每30秒检查一次

    // 清理函数
    return () => {
      // 移除事件监听器
      events.forEach((eventName) => {
        window.removeEventListener(eventName, updateLastActiveTime)
      })

      // 清除定时器
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [hasPermission, router])

  // 如果正在检查权限，显示加载状态
  if (isChecking) {
    return (
      <div className="min-h-screen surface-variant flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-secondary">检查权限中...</p>
        </div>
      </div>
    )
  }

  // 如果没有权限，显示加载状态（正在重定向）
  // 注意：实际重定向已在 checkAdminPermission 中执行，这里只是防止闪烁
  if (!hasPermission) {
    return (
      <div className="min-h-screen surface-variant flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-secondary">正在跳转...</p>
        </div>
      </div>
    )
  }

  // 有权限，渲染子组件
  return <>{children}</>
}
