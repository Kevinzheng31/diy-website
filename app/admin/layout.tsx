'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import Link from 'next/link'

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isChecking, setIsChecking] = useState(true)
  const [hasPermission, setHasPermission] = useState(false)

  useEffect(() => {
    async function checkAdminPermission() {
      try {
        // 检查是否已登录
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError || !session) {
          // 未登录，重定向到登录页
          router.push('/admin/login')
          return
        }

        // 已登录，检查 profiles.admin 字段
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('admin')
          .eq('id', session.user.id)
          .single()

        if (profileError) {
          console.error('Failed to fetch profile:', profileError)
          // 如果查询失败，可能是 profiles 表不存在或用户没有 profile
          // 重定向到登录页
          router.push('/admin/login')
          return
        }

        // 检查 admin 字段
        if (profile && profile.admin === true) {
          // 有管理员权限
          setHasPermission(true)
        } else {
          // 没有管理员权限
          setHasPermission(false)
        }
      } catch (error) {
        console.error('Error checking admin permission:', error)
        router.push('/admin/login')
      } finally {
        setIsChecking(false)
      }
    }

    // 如果已经在登录页，不需要检查权限
    if (pathname === '/admin/login') {
      setIsChecking(false)
      return
    }

    checkAdminPermission()
  }, [router, pathname])

  // 如果正在检查权限，显示加载状态
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">检查权限中...</p>
        </div>
      </div>
    )
  }

  // 如果在登录页，直接渲染子组件
  if (pathname === '/admin/login') {
    return <>{children}</>
  }

  // 如果没有权限，显示无权限页面
  if (!hasPermission) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="text-6xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">无权限访问</h1>
          <p className="text-gray-600 mb-6">您没有访问后台管理系统的权限</p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
          >
            返回首页
          </Link>
        </div>
      </div>
    )
  }

  // 有权限，渲染子组件
  return <>{children}</>
}

