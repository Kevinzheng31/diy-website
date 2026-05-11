'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { getAdminProfileFlag } from '@/lib/supabase/adminProfile'
import { FormInput, FormField } from '@/components/admin/Form'
import BrandLogo from '@/components/BrandLogo'

const REQUEST_TIMEOUT_MS = 15000

function withTimeout<T = any>(promise: Promise<T>, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out. Please check your network and try again.`))
    }, REQUEST_TIMEOUT_MS)

    promise
      .then((value) => {
        clearTimeout(timer)
        resolve(value)
      })
      .catch((error) => {
        clearTimeout(timer)
        reject(error)
      })
  })
}

async function waitForSession(maxAttempts = 6, delayMs = 250) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (session?.user) {
      return session
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs))
  }
  return null
}

export default function AdminLoginPage() {
  const router = useRouter()
  const [nextPath, setNextPath] = useState('/admin')

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const params = new URLSearchParams(window.location.search)
    const raw = params.get('next')
    if (!raw || !raw.startsWith('/admin')) {
      setNextPath('/admin')
      return
    }
    setNextPath(raw)
  }, [])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [statusText, setStatusText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    async function checkExistingSession() {
      try {
        const {
          data: { session },
        } = await withTimeout(supabase.auth.getSession(), 'Session check')

        if (!session?.user) {
          return
        }

        const adminResult = await withTimeout(
          getAdminProfileFlag(supabase, session.user.id),
          'Admin profile check'
        )

        if (!adminResult.error && adminResult.isAdmin) {
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('adminVerified', 'true')
            sessionStorage.setItem('adminVerifiedAt', Date.now().toString())
          }
          router.replace(nextPath)
          router.refresh()
        }
      } catch (checkError) {
        console.error('Failed to check existing admin session:', checkError)
      } finally {
        setIsChecking(false)
      }
    }

    checkExistingSession()
  }, [nextPath, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return

    setError('')
    setStatusText('Submitting credentials...')
    setIsLoading(true)

    try {
      const normalizedEmail = email.trim()
      if (!normalizedEmail || !password) {
        setError('Please enter email and password.')
        return
      }

      const { data, error: authError } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        }),
        'Sign in'
      )

      if (authError || !data.user) {
        const message = authError?.message?.toLowerCase() || ''
        if (message.includes('invalid login credentials')) {
          setError('Invalid email or password.')
        } else if (message.includes('email not confirmed')) {
          setError('Email is not confirmed yet.')
        } else {
          setError(authError?.message || 'Login failed.')
        }
        setStatusText('')
        return
      }

      setStatusText('Establishing session...')
      const establishedSession = data.session ?? (await withTimeout(waitForSession(), 'Session establish'))
      if (!establishedSession?.user) {
        setError('Login succeeded but session was not established. Please try again.')
        setStatusText('')
        return
      }

      setStatusText('Verifying admin permission...')
      const adminResult = await withTimeout(
        getAdminProfileFlag(supabase, establishedSession.user.id),
        'Admin profile query'
      )

      if (adminResult.error) {
        setError(`Cannot verify admin permission: ${adminResult.error.message}`)
        setStatusText('')
        await supabase.auth.signOut()
        return
      }

      if (!adminResult.profileExists) {
        setError('Profile not found. Please contact support.')
        setStatusText('')
        await supabase.auth.signOut()
        return
      }

      if (!adminResult.isAdmin) {
        setError('This account is not an admin account.')
        setStatusText('')
        await supabase.auth.signOut()
        return
      }

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('adminVerified', 'true')
        sessionStorage.setItem('adminVerifiedAt', Date.now().toString())
      }

      setStatusText('Login successful. Redirecting...')
      router.replace(nextPath)
      router.refresh()

      if (typeof window !== 'undefined') {
        setTimeout(() => {
          if (window.location.pathname.startsWith('/admin/login')) {
            window.location.assign(nextPath)
          }
        }, 800)
      }
    } catch (submitError: any) {
      setError(submitError?.message || 'Unexpected error occurred during login.')
      setStatusText('')
    } finally {
      setIsLoading(false)
    }
  }

  const isFormValid = email.trim() !== '' && password !== ''

  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking existing session...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8">
          <div className="flex justify-center mb-6">
            <Link href="/">
              <BrandLogo variant="full" />
            </Link>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">Admin Login</h1>
          <p className="text-gray-600 text-center mb-6">Sign in to access admin dashboard.</p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {!error && statusText && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-700">{statusText}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Email" required>
              <FormInput
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                placeholder="Enter your email"
                required
                autoComplete="email"
              />
            </FormField>

            <FormField label="Password" required>
              <FormInput
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
              />
            </FormField>

            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className={`w-full px-6 py-3 rounded-lg font-semibold transition-colors ${
                isFormValid && !isLoading
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-blue-600 hover:text-blue-700 font-semibold">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
