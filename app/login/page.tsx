'use client'

import { Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/store/authStore'
import BrandLogo from '@/components/BrandLogo'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login, isHydrated, currentUser } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // 如果已登录，根据 redirect 参数跳转
  useEffect(() => {
    if (isHydrated && currentUser) {
      const redirect = searchParams.get('redirect')
      if (redirect) {
        router.push(decodeURIComponent(redirect))
      } else {
        router.push('/')
      }
    }
  }, [isHydrated, currentUser, searchParams, router])

  // 如果还未加载完成，显示加载状态
  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 处理登录
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const result = await login(email, password)
      
      if (result.success) {
        // 登录成功，根据 redirect 参数跳转
        const redirect = searchParams.get('redirect')
        if (redirect) {
          router.push(decodeURIComponent(redirect))
        } else {
          router.push('/')
        }
      } else {
        // 登录失败，显示错误信息
        setError(result.error || '登录失败，请重试')
      }
    } catch (err) {
      setError('登录失败，请重试')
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
          <div className="flex justify-center mb-6">
            <Link href="/">
              <BrandLogo variant="full" />
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">登录</h1>
          <p className="text-gray-600 text-center mb-6">欢迎回来</p>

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

          {/* 注册链接 */}
          <div className="mt-6 text-center">
            <p className="text-gray-600">
              没有账号？{' '}
              <Link href="/register" className="text-blue-600 hover:text-blue-700 font-semibold">
                去注册
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    }>
      <LoginContent />
    </Suspense>
  )
}

