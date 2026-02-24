'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// 重定向到装机中心
export default function BuildsPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/build-center/recommended')
  }, [router])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <p className="text-muted-foreground">正在跳转...</p>
    </div>
  )
}
