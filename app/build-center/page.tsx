'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function BuildCenterPage() {
  const router = useRouter()

  // 默认跳转到推荐整机页面
  useEffect(() => {
    router.replace('/build-center/recommended')
  }, [router])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <p className="text-gray-600">加载中...</p>
    </div>
  )
}

