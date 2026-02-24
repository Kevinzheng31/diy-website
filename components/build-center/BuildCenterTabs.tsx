'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const tabs = [
  {
    href: '/build-center/recommended',
    label: '推荐整机',
    description: '适合新手',
  },
  {
    href: '/build-center/custom',
    label: '自定义装机',
    description: '适合有经验的用户',
  },
]

export default function BuildCenterTabs() {
  const pathname = usePathname()

  return (
    <div className="mb-8">
      <nav className="flex space-x-4 border-b">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'px-4 py-3 text-sm font-medium transition-colors relative',
                'hover:text-foreground',
                isActive
                  ? 'text-foreground border-b-2 border-primary -mb-px'
                  : 'text-muted-foreground'
              )}
            >
              {tab.label}
              <span className={cn(
                'ml-2 text-xs',
                isActive ? 'text-muted-foreground' : 'text-muted-foreground/60'
              )}>
                ({tab.description})
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
