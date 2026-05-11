import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname
  const isStaticAsset = pathname.startsWith('/_next/') || /\.[^/]+$/.test(pathname)
  const isApiRoute = pathname.startsWith('/api/')

  // Never run auth/session middleware for static assets or API routes.
  // This protects CSS/JS/image requests from accidental middleware interception.
  if (isStaticAsset || isApiRoute || pathname === '/favicon.ico') {
    return NextResponse.next()
  }

  const isAdmainRoute = pathname === '/admain' || pathname.startsWith('/admain/')

  if (isAdmainRoute) {
    const correctedUrl = req.nextUrl.clone()
    correctedUrl.pathname = pathname.replace(/^\/admain/, '/admin')
    return NextResponse.redirect(correctedUrl)
  }

  const res = NextResponse.next()
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

  try {
    const supabase = createMiddlewareClient(
      { req, res },
      { supabaseUrl, supabaseKey }
    )
    await supabase.auth.getSession()
  } catch (error) {
    // Keep frontend rendering stable even if auth middleware fails.
    console.error('[middleware] session check failed:', error)
  }

  return res
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
}

