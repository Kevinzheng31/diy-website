'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  // 检查是否已经登录且有权限
  useEffect(() => {
    async function checkExistingSession() {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()
        
        if (sessionError) {
          console.error('Session error:', sessionError)
          setIsChecking(false)
          return
        }

        if (session && session.user) {
          // 已登录，检查是否有管理员权限
          const userId = session.user.id
          console.log('Checking existing session for user:', userId)

          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', userId)
            .maybeSingle()

          console.log('Profile query result:', { profile, profileError, userId })

          if (profileError) {
            console.error('Error fetching profile:', profileError)
            setIsChecking(false)
            return
          }

          if (profile && profile.is_admin === true) {
            // 已有权限，检查是否有后台会话标记
            if (typeof window !== 'undefined') {
              const adminVerified = sessionStorage.getItem('adminVerified')
              if (adminVerified) {
                // 已有后台会话标记，直接跳转
                console.log('Admin session verified, redirecting to /admin')
                router.push('/admin')
                return
              }
            }
          } else {
            console.log('No admin permission. is_admin value:', profile?.is_admin)
          }
        }
      } catch (error) {
        // 忽略错误，继续显示登录页
        console.error('Error checking session:', error)
      } finally {
        setIsChecking(false)
      }
    }

    checkExistingSession()
  }, [router])

  // 如果正在检查，显示加载状态
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">检查登录状态...</p>
        </div>
      </div>
    )
  }

  // 处理登录
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      // 使用 Supabase Auth 登录
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      })

      if (authError) {
        setError(authError.message || '登录失败，请检查邮箱和密码')
        setIsLoading(false)
        return
      }

      if (!data.user) {
        setError('登录失败，请重试')
        setIsLoading(false)
        return
      }

      // 登录成功，检查管理员权限
      const userId = data.user.id
      console.log('Login successful, checking admin permission for user:', userId)

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', userId)
        .maybeSingle()

      console.log('Profile query result after login:', { profile, profileError, userId })

      if (profileError) {
        console.error('Error fetching profile after login:', profileError)
        setError(`无法验证管理员权限: ${profileError.message || '请稍后重试'}`)
        setIsLoading(false)
        return
      }

      if (!profile) {
        console.log('Profile not found for user:', userId)
        setError('未找到用户资料，请联系管理员')
        setIsLoading(false)
        await supabase.auth.signOut()
        return
      }

      if (profile.is_admin === true) {
        // NEW: sessionStorage 后台会话保护 - 设置后台会话标记和时间戳
        // 当标签页关闭时，sessionStorage 会自动清空，再次访问后台需要重新验证
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('adminVerified', 'true')
          sessionStorage.setItem('adminVerifiedAt', Date.now().toString())
          console.log('Admin session verified, sessionStorage set')
        }
        // 有管理员权限，跳转到后台首页
        console.log('Admin permission granted, redirecting to /admin')
        router.push('/admin')
      } else {
        // 没有管理员权限
        console.log('Admin permission denied. is_admin value:', profile.is_admin)
        setError('您没有访问后台管理系统的权限')
        setIsLoading(false)
        // 登出用户
        await supabase.auth.signOut()
      }
    } catch (err: any) {
      setError(err.message || '登录失败，请重试')
    } finally {
      setIsLoading(false)
    }
  }

  // 验证表单
  const isFormValid = email.trim() !== '' && password.length >= 6

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">后台登录</h1>
          <p className="text-gray-600 text-center mb-6">管理员登录入口</p>

          {/* 错误提示 */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 邮箱 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                邮箱
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="请输入邮箱"
                required
              />
            </div>

            {/* 密码 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密码
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 caret-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="请输入密码（至少6位）"
                required
                minLength={6}
              />
            </div>

            {/* 登录按钮 */}
            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className={`w-full px-6 py-3 rounded-lg font-semibold transition-colors ${
                isFormValid && !isLoading
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isLoading ? '登录中...' : '登录'}
            </button>
          </form>

          {/* 返回首页链接 */}
          <div className="mt-6 text-center">
            <Link href="/" className="text-blue-600 hover:text-blue-700 font-semibold">
              返回首页
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

