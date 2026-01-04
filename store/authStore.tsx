'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { User as SupabaseUser } from '@supabase/supabase-js'

// 用户数据结构（兼容前端使用）
export interface User {
  id: string
  email: string
  name?: string  // 可选，用于显示（暂时使用 email 前缀）
}

// 认证状态接口
interface AuthState {
  currentUser: User | null
  isHydrated: boolean
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
}

// 创建 Context
const AuthContext = createContext<AuthState | undefined>(undefined)

// 将 Supabase User 转换为前端 User 格式
function transformSupabaseUser(user: SupabaseUser | null): User | null {
  if (!user) return null
  
  // 从 email 提取 name（使用 @ 之前的部分）
  const emailName = user.email?.split('@')[0] || '用户'
  
  return {
    id: user.id,
    email: user.email || '',
    name: emailName
  }
}

// AuthProvider 组件
export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)

  // 【修复】初始化：从 Supabase session 获取当前用户
  // 确保 session 恢复完成后，设置 isHydrated = true
  // 并且在 auth 状态变化时也设置 isHydrated = true，确保状态同步
  useEffect(() => {
    let mounted = true

    // 获取初始 session
    async function getInitialSession() {
      try {
        console.log('[AuthStore] 开始获取初始 session')
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('[AuthStore] 获取 session 失败:', error)
          if (mounted) {
            setCurrentUser(null)
            setIsHydrated(true)
            console.log('[AuthStore] Session 获取失败，设置 isHydrated = true')
          }
          return
        }

        if (mounted) {
          setCurrentUser(transformSupabaseUser(session?.user ?? null))
          setIsHydrated(true)
          console.log('[AuthStore] 初始 session 获取完成，isHydrated = true, hasUser =', !!session?.user)
        }
      } catch (error) {
        console.error('[AuthStore] 获取初始 session 异常:', error)
        if (mounted) {
          setCurrentUser(null)
          setIsHydrated(true)
          console.log('[AuthStore] 异常处理，设置 isHydrated = true')
        }
      }
    }

    getInitialSession()

    // 【修复】监听 auth 状态变化，确保在状态变化时也设置 isHydrated = true
    // 原因：onAuthStateChange 可能在 getInitialSession 之前触发，需要确保 isHydrated 被设置
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[AuthStore] Auth state changed:', event, session?.user?.email)
      
      if (mounted) {
        setCurrentUser(transformSupabaseUser(session?.user ?? null))
        // 【修复】确保在 auth 状态变化时也设置 isHydrated = true
        // 原因：如果 onAuthStateChange 在 getInitialSession 完成之前触发，需要确保 hydration 标记被设置
        setIsHydrated(true)
        console.log('[AuthStore] Auth state 更新完成，isHydrated = true, hasUser =', !!session?.user)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // 注册新用户
  const register = async (name: string, email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { success: false, error: '邮箱格式不正确' }
    }

    // 验证密码长度
    if (password.length < 6) {
      return { success: false, error: '密码至少需要6位' }
    }

    try {
      // 使用 Supabase Auth 注册
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: password,
        options: {
          // 可以在这里添加额外的 metadata，但 profiles 表的触发器会自动创建记录
          // emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      })

      if (error) {
        console.error('Registration error:', error)
        
        // 处理常见错误
        if (error.message.includes('already registered') || error.message.includes('already exists')) {
          return { success: false, error: '该邮箱已被注册' }
        }
        
        return { success: false, error: error.message || '注册失败，请重试' }
      }

      if (!data.user) {
        return { success: false, error: '注册失败，请重试' }
      }

      // 注册成功，创建 profiles 记录
      try {
        // 先检查记录是否已存在
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', data.user.id)
          .single()

        // 如果记录不存在，则插入
        if (!existingProfile) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              email: data.user.email || email.trim().toLowerCase(),
              is_admin: false,
              created_at: new Date().toISOString()
            })

          if (profileError) {
            // 写入失败，记录错误但不阻止注册成功
            console.error('Failed to create profile:', profileError)
          }
        }
        // 如果记录已存在，跳过（不报错）
      } catch (profileErr: any) {
        // 捕获异常，记录但不阻止注册成功
        console.error('Exception while creating profile:', profileErr)
      }

      // 注册成功
      // 注意：Supabase 默认需要邮箱确认，如果启用邮箱确认，用户状态可能是 unconfirmed
      // 如果不需要邮箱确认，用户会自动登录，onAuthStateChange 会触发
      
      console.log('Registration successful:', data.user.email)
      return { success: true }
    } catch (err: any) {
      console.error('Registration exception:', err)
      return { success: false, error: err.message || '注册失败，请重试' }
    }
  }

  // 登录
  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { success: false, error: '邮箱格式不正确' }
    }

    // 验证密码长度
    if (password.length < 6) {
      return { success: false, error: '密码至少需要6位' }
    }

    try {
      // 使用 Supabase Auth 登录
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      })

      if (error) {
        console.error('Login error:', error)
        
        // 处理常见错误
        if (error.message.includes('Invalid login credentials') || error.message.includes('invalid')) {
          return { success: false, error: '邮箱或密码错误' }
        }
        
        return { success: false, error: error.message || '登录失败，请重试' }
      }

      if (!data.user) {
        return { success: false, error: '登录失败，请重试' }
      }

      // 登录成功
      // onAuthStateChange 会自动触发，更新 currentUser
      console.log('Login successful:', data.user.email)
      return { success: true }
    } catch (err: any) {
      console.error('Login exception:', err)
      return { success: false, error: err.message || '登录失败，请重试' }
    }
  }

  // 登出
  const logout = async (): Promise<void> => {
    try {
      const { error } = await supabase.auth.signOut()
      
      if (error) {
        console.error('Logout error:', error)
      } else {
        console.log('Logout successful')
        // onAuthStateChange 会自动触发，将 currentUser 设为 null
      }
    } catch (err) {
      console.error('Logout exception:', err)
    }
  }

  const value: AuthState = {
    currentUser,
    isHydrated,
    register,
    login,
    logout
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// 自定义 Hook：使用认证
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
