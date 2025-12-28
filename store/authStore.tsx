'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

// 用户数据结构
export interface User {
  id: number
  name: string
  email: string
  passwordHash: string
}

// 认证状态接口
interface AuthState {
  currentUser: User | null
  isHydrated: boolean
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
}

// localStorage 键名
const USERS_STORAGE_KEY = 'diy-website-users'
const CURRENT_USER_STORAGE_KEY = 'diy_user'

// 创建 Context
const AuthContext = createContext<AuthState | undefined>(undefined)

// AuthProvider 组件
export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true) // 跟踪初始化状态

  // 初始化：从 localStorage 读取当前用户（仅在客户端）
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(CURRENT_USER_STORAGE_KEY)
      if (storedUser) {
        const user = JSON.parse(storedUser) as User
        // 验证用户数据格式
        if (user && user.id && user.name && user.email && user.passwordHash) {
          setCurrentUser(user)
        } else {
          // 如果数据格式不正确，清除损坏的数据
          console.warn('Invalid user data detected, clearing localStorage')
          localStorage.removeItem(CURRENT_USER_STORAGE_KEY)
        }
      }
      // 无论是否有用户，都标记为已初始化
    } catch (error) {
      console.error('Failed to load user from localStorage:', error)
      // 如果解析失败，清除可能损坏的数据
      try {
        localStorage.removeItem(CURRENT_USER_STORAGE_KEY)
      } catch (e) {
        // 忽略清除失败的错误
      }
    } finally {
      setIsInitializing(false)
      setIsHydrated(true)
    }
  }, [])

  // 同步当前用户到 localStorage（仅在用户主动操作时，不在初始化时）
  useEffect(() => {
    // 只有在初始化完成后才执行同步逻辑
    if (!isHydrated || isInitializing) {
      return
    }

    try {
      if (currentUser) {
        // 保存用户到 localStorage
        localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(currentUser))
      } else {
        // 只有在用户明确登出时才删除（通过检查是否是初始化阶段来判断）
        // 这里 currentUser 为 null 且不是初始化阶段，说明是用户主动登出
        localStorage.removeItem(CURRENT_USER_STORAGE_KEY)
      }
    } catch (error) {
      console.error('Failed to save user to localStorage:', error)
    }
  }, [currentUser, isHydrated, isInitializing])

  // 获取所有用户
  const getAllUsers = (): User[] => {
    try {
      const stored = localStorage.getItem(USERS_STORAGE_KEY)
      if (stored) {
        const users = JSON.parse(stored) as User[]
        if (Array.isArray(users)) {
          return users
        }
      }
    } catch (error) {
      console.error('Failed to load users from localStorage:', error)
    }
    return []
  }

  // 保存所有用户
  const saveAllUsers = (users: User[]) => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
    } catch (error) {
      console.error('Failed to save users to localStorage:', error)
    }
  }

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

    // 检查邮箱是否已存在
    const users = getAllUsers()
    if (users.some(user => user.email === email)) {
      return { success: false, error: '该邮箱已被注册' }
    }

    // 创建新用户
    const newUser: User = {
      id: Date.now(), // 使用时间戳作为ID
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: btoa(password) // 使用 btoa 简单编码
    }

    // 保存用户
    users.push(newUser)
    saveAllUsers(users)

    // 自动登录
    setCurrentUser(newUser)
    // 注册成功后立即保存到 localStorage（不等待 useEffect）
    try {
      localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(newUser))
    } catch (error) {
      console.error('Failed to save user to localStorage after register:', error)
    }

    return { success: true }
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

    // 查找用户
    const users = getAllUsers()
    const user = users.find(u => u.email === email.trim().toLowerCase())

    if (!user) {
      return { success: false, error: '邮箱或密码错误' }
    }

    // 验证密码
    const inputPasswordHash = btoa(password)
    if (user.passwordHash !== inputPasswordHash) {
      return { success: false, error: '邮箱或密码错误' }
    }

    // 登录成功
    setCurrentUser(user)
    // 登录成功后立即保存到 localStorage（不等待 useEffect）
    try {
      localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user))
    } catch (error) {
      console.error('Failed to save user to localStorage after login:', error)
    }
    return { success: true }
  }

  // 登出
  const logout = () => {
    setCurrentUser(null)
    // 登出时立即删除 localStorage（不等待 useEffect）
    try {
      localStorage.removeItem(CURRENT_USER_STORAGE_KEY)
    } catch (error) {
      console.error('Failed to remove user from localStorage after logout:', error)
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

