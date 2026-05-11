import { createClient } from '@supabase/supabase-js'
import { NextRequest } from 'next/server'
import { getAdminProfileFlag } from './adminProfile'

export async function verifyAdminUser(request: NextRequest): Promise<{
  user: { id: string; email: string | undefined }
  isAdmin: boolean
} | null> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      console.error('Missing Supabase environment variables')
      return null
    }

    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')
    if (!token) {
      return null
    }

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    const {
      data: { user },
      error: userError,
    } = await supabaseAuth.auth.getUser(token)

    if (userError || !user) {
      return null
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    const adminResult = await getAdminProfileFlag(supabase, user.id)
    if (adminResult.error || !adminResult.profileExists) {
      console.error('Failed to query admin profile:', adminResult.error)
      return null
    }

    return {
      user: {
        id: user.id,
        email: user.email,
      },
      isAdmin: adminResult.isAdmin,
    }
  } catch (error) {
    console.error('Failed to verify admin user:', error)
    return null
  }
}
