'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'

// 重定向到新的装机方案详情页
export default function RecommendBuildDetailPage() {
  const params = useParams()
  const router = useRouter()
  const buildId = params.id as string

  useEffect(() => {
    if (buildId) {
      router.replace(`/builds/${buildId}`)
    } else {
      router.replace('/build-center/recommended')
    }
  }, [buildId, router])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <p className="text-muted-foreground">正在跳转...</p>
    </div>
  )
}
