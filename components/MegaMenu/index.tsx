'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { getCategoriesForNavigation, type NavCategoryGroup } from '@/lib/data/categories'

const DOMAIN_ICONS: Record<string, React.ReactNode> = {
  computer_parts: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
    </svg>
  ),
  prebuilt: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  peripherals: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
    </svg>
  ),
}

interface MegaMenuProps {
  isOpen: boolean
  onClose: () => void
}

export default function MegaMenu({ isOpen, onClose }: MegaMenuProps) {
  const [groups, setGroups] = useState<NavCategoryGroup[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    // 【STEP 1: 检查组件是否被多次调用】
    console.log('[COMPONENT_TRACE] MegaMenu useEffect 执行，isOpen=', isOpen)
    getCategoriesForNavigation().then((data) => {
      if (!cancelled) {
        // 【P0 兜底保护】在组件层再次执行强制去重，确保 UI 层绝对不会显示重复项
        // 这是为了保证用户层级的分类唯一性，即使数据层有问题，UI 层也要保证唯一性
        const deduplicatedData: NavCategoryGroup[] = data.map(group => {
          const seenLabels = new Map<string, { slug: string; label: string }>()
          const uniqueChildren: { slug: string; label: string }[] = []
          
          for (const child of group.children) {
            const normalizedLabel = (child.label || '').trim()
            if (!normalizedLabel) continue
            
            // 如果 label 已存在，跳过（保留第一次出现的项）
            if (seenLabels.has(normalizedLabel)) {
              const existing = seenLabels.get(normalizedLabel)!
              console.warn(`  ⚠️ [组件层兜底去重] 跳过重复 label: "${normalizedLabel}" (slug=${child.slug}, 已存在 slug=${existing.slug})`)
              continue
            }
            
            seenLabels.set(normalizedLabel, child)
            uniqueChildren.push(child)
          }
          
          return {
            ...group,
            children: uniqueChildren
          }
        })

        // 【诊断日志 Step 3】前端接收到的数据
        console.log('=== MegaMenu 组件接收数据诊断 ===')
        console.log('接收到的 groups 数量:', deduplicatedData?.length ?? 0)
        if (deduplicatedData && deduplicatedData.length > 0) {
          deduplicatedData.forEach((group, idx) => {
            console.log(`Group [${idx}] domain=${group.domain}, label=${group.label}, children数量=${group.children.length}`)
            
            // 【强制校验】检查 label 唯一性
            const labelCount = new Map<string, number>()
            group.children.forEach(ch => {
              const label = (ch.label || '').trim()
              if (label) {
                labelCount.set(label, (labelCount.get(label) || 0) + 1)
              }
            })
            labelCount.forEach((count, label) => {
              if (count > 1) {
                console.error(`  ✗ [组件层唯一性校验失败] ${group.label} 组中 label="${label}" 仍出现 ${count} 次！`)
              }
            })
            
            if (group.children.length > 0) {
              console.log(`  子项列表:`, group.children.map(ch => `${ch.slug}(${ch.label})`).join(', '))
            }
          })
        }
        console.log('====================================')
        setGroups(deduplicatedData)
      }
    }).catch((e) => console.error('加载分类失败:', e)).finally(() => {
      if (!cancelled) setIsLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  if (!isOpen) return null

  return (
    <div className="absolute left-0 top-full pt-2 z-50">
      <div className="bg-white border rounded-lg shadow-lg min-w-[700px] animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="px-6 py-5">
          {isLoading ? (
            <div className="grid grid-cols-3 gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-4">
                  <div className="h-6 w-24 bg-gray-200 rounded animate-pulse" />
                  <div className="space-y-2">
                    {[1, 2, 3, 4].map((j) => (
                      <div key={j} className="h-4 w-20 bg-gray-100 rounded animate-pulse" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : groups.length > 0 ? (
            <div className="grid grid-cols-3 gap-8">
              {groups.map((g) => (
                <div key={g.domain} className="space-y-3 min-w-[180px]">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                    <span className="text-primary">{DOMAIN_ICONS[g.domain] ?? null}</span>
                    <h3 className="font-semibold text-gray-900">{g.label}</h3>
                  </div>
                  <ul className="space-y-0.5">
                    {g.children.map((ch, idx) => {
                      // 【P0 渲染层最终保护】开发环境保护性断言 - 检查 label 唯一性
                      if (process.env.NODE_ENV === 'development') {
                        const duplicateByLabel = g.children.filter(c => (c.label || '').trim() === (ch.label || '').trim())
                        if (duplicateByLabel.length > 1) {
                          console.error(`[MegaMenu 渲染错误] 检测到重复 label: "${ch.label}" 在 ${g.label} 组中出现 ${duplicateByLabel.length} 次！`, {
                            group: g.domain,
                            slug: ch.slug,
                            label: ch.label,
                            allDuplicates: duplicateByLabel.map(d => ({ slug: d.slug, label: d.label })),
                            sourceFile: 'components/MegaMenu/index.tsx'
                          })
                        }
                      }
                      // 使用 domain + slug 作为 key，确保唯一性
                      return (
                        <li key={`${g.domain}-${ch.slug}-${idx}`}>
                          <Link
                            href={`/products?domain=${g.domainParam}&category=${ch.slug}`}
                            onClick={onClose}
                            className="block py-1.5 px-2 text-sm text-gray-600 hover:text-primary hover:bg-gray-50 rounded transition-colors"
                          >
                            {ch.label}
                          </Link>
                        </li>
                      )
                    })}
                    {g.children.length > 0 && (
                      <li className="pt-2 mt-2 border-t border-gray-100">
                        <Link
                          href={`/products?domain=${g.domainParam}`}
                          onClick={onClose}
                          className="block py-1.5 px-2 text-sm text-primary hover:text-primary/80 hover:bg-primary/5 rounded transition-colors font-medium"
                        >
                          查看全部 {g.label} →
                        </Link>
                      </li>
                    )}
                    {g.children.length === 0 && (
                      <li className="py-2 px-2 text-sm text-gray-400">暂无分类</li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">分类加载失败，请刷新页面重试</div>
          )}
        </div>
      </div>
    </div>
  )
}
