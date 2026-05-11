'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import { getAdminProfileFlag } from '@/lib/supabase/adminProfile'

interface ProtectedLayoutProps {
  children: React.ReactNode
}

const ADMIN_IDLE_TIMEOUT = 30 * 60 * 1000

export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const router = useRouter()
  const [isChecking, setIsChecking] = useState(true)
  const [hasPermission, setHasPermission] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    async function checkAdminPermission() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError || !session?.user) {
          router.replace('/admin/login')
          return
        }

        const adminResult = await getAdminProfileFlag(supabase, session.user.id)

        if (adminResult.error || !adminResult.profileExists || !adminResult.isAdmin) {
          router.replace('/admin/login')
          return
        }

        if (typeof window !== 'undefined') {
          sessionStorage.setItem('adminVerified', 'true')
          sessionStorage.setItem('adminVerifiedAt', Date.now().toString())
        }
        setHasPermission(true)
      } catch (error) {
        console.error('Error checking admin permission:', error)
        router.replace('/admin/login')
      } finally {
        setIsChecking(false)
      }
    }

    checkAdminPermission()
  }, [router])

  useEffect(() => {
    if (!hasPermission || typeof window === 'undefined') {
      return
    }

    const updateLastActiveTime = () => {
      sessionStorage.setItem('adminVerifiedAt', Date.now().toString())
    }

    const events = ['click', 'keydown', 'mousemove', 'scroll', 'touchstart']
    events.forEach((eventName) => {
      window.addEventListener(eventName, updateLastActiveTime, { passive: true })
    })

    intervalRef.current = setInterval(() => {
      const adminVerifiedAt = sessionStorage.getItem('adminVerifiedAt')
      if (!adminVerifiedAt) {
        return
      }

      const idleTime = Date.now() - parseInt(adminVerifiedAt, 10)
      if (Number.isNaN(idleTime) || idleTime >= ADMIN_IDLE_TIMEOUT) {
        sessionStorage.removeItem('adminVerified')
        sessionStorage.removeItem('adminVerifiedAt')
        router.replace('/admin/login')
      }
    }, 30 * 1000)

    return () => {
      events.forEach((eventName) => {
        window.removeEventListener(eventName, updateLastActiveTime)
      })
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [hasPermission, router])

  if (isChecking || !hasPermission) {
    return (
      <div className="min-h-screen surface-variant flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-secondary">Checking permission...</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
