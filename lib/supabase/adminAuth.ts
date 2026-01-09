// 管理员权限检查工具函数
import { createClient } from '@supabase/supabase-js'
import { NextRequest } from 'next/server'

/**
 * 从请求中验证用户身份并检查管理员权限
 * 
 * @param request Next.js Request 对象
 * @returns 返回用户信息和管理员状态，如果验证失败返回 null
 */
export async function verifyAdminUser(request: NextRequest): Promise<{
  user: { id: string; email: string | undefined }
  isAdmin: boolean
} | null> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      console.error('缺少 Supabase 环境变量')
      return null
    }

    // 1. 从请求头获取 Bearer Token
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
      return null
    }

    // 2. 创建 Supabase 客户端（用于验证用户身份）
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 3. 验证 Token 并获取用户信息
    const {
      data: { user },
      error: userError
    } = await supabaseAuth.auth.getUser(token)

    if (userError || !user) {
      return null
    }

    // 4. 创建使用 Service Role Key 的客户端（用于查询管理员权限）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 5. 查询用户的管理员权限
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle()

    if (profileError || !profile) {
      console.error('查询管理员权限失败:', profileError)
      return null
    }

    return {
      user: {
        id: user.id,
        email: user.email
      },
      isAdmin: profile.is_admin === true
    }
  } catch (error) {
    console.error('验证管理员用户失败:', error)
    return null
  }
}

