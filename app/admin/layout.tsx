'use client'

// 根布局 - 路由分组后，具体的守卫逻辑在 (protected)/layout.tsx 中处理
// 登录页面在 (auth) 分组中，不受此布局影响

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return <>{children}</>
}
