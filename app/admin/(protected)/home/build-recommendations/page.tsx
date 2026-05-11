'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function BuildRecommendationsPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/admin/pc-builds')
  }, [router])

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <p className="text-sm text-muted-foreground">正在跳转到统一的装机方案管理页...</p>
    </div>
  )
}
