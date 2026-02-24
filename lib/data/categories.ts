/**
 * 分类唯一数据层：Header 下拉与 Sidebar 筛选共用，禁止各自独立请求或二次分组
 * 返回标准结构：{ domain, label, children }[]，按 slug 去重，不重复展示
 */

import type { Category } from '@/types/category'

/** 导航用产品域（与 URL domain 的对应：computer_parts→part, prebuilt→build, peripherals→peripheral） */
export type NavDomain = 'computer_parts' | 'prebuilt' | 'peripherals'

export interface NavCategoryGroup {
  domain: NavDomain
  label: string
  /** 用于 /products?domain=xxx&category=slug 的 domain 值 */
  domainParam: 'part' | 'build' | 'peripheral'
  children: { slug: string; label: string }[]
}

const DOMAIN_TO_NAV: Record<string, NavDomain> = {
  part: 'computer_parts',
  parts: 'computer_parts',
  build: 'prebuilt',
  builds: 'prebuilt',
  peripheral: 'peripherals',
  peripherals: 'peripherals',
}

const NAV_LABELS: Record<NavDomain, string> = {
  computer_parts: '电脑配件',
  prebuilt: '整机配置',
  peripherals: '外设设备',
}

const NAV_TO_PARAM: Record<NavDomain, 'part' | 'build' | 'peripheral'> = {
  computer_parts: 'part',
  prebuilt: 'build',
  peripherals: 'peripheral',
}

/** 整机配置下的 sort 顺序（按名称或 slug 约定） */
const BUILD_SLUG_ORDER = ['entry-build', 'mid-build', 'high-build', 'ultimate-build']

function compareBuildSlug(a: string, b: string): number {
  const i = BUILD_SLUG_ORDER.indexOf(a)
  const j = BUILD_SLUG_ORDER.indexOf(b)
  if (i !== -1 && j !== -1) return i - j
  if (i !== -1) return -1
  if (j !== -1) return 1
  return a.localeCompare(b)
}

/**
 * 将原始分类列表转为导航/侧栏使用的分组结构，按 slug 去重，每个分类只出现在一个 domain 下
 */
export function buildNavCategoryGroups(categories: Category[]): NavCategoryGroup[] {
  // 【STEP 2: 来源标签化日志】打印数据来源
  console.log('[MENU_SOURCE:category_table]', categories?.map(c => `${c.name}(${c.slug})`).join(', ') || '无数据')
  console.log('[buildNavCategoryGroups] 输入 categories 数量:', categories?.length ?? 0)
  
  // 【诊断日志 Step 2 详细】输入数据检查
  const inputSlugCount = new Map<string, number>()
  categories?.forEach(c => {
    const slug = (c.slug || '').trim()
    if (slug) inputSlugCount.set(slug, (inputSlugCount.get(slug) || 0) + 1)
  })
  inputSlugCount.forEach((count, slug) => {
    if (count > 1) {
      console.log(`  ✗ 输入数据重复: slug=${slug} 出现 ${count} 次`)
      // 打印重复项的详细信息
      const duplicates = categories?.filter(c => (c.slug || '').trim() === slug) || []
      duplicates.forEach((dup, idx) => {
        console.log(`    重复项[${idx}]: id=${dup.id}, name=${dup.name}, domain=${dup.domain}`)
      })
    }
  })

  // 【关键修复】严格按 slug 去重，如果遇到重复的 slug，保留第一个（按 id 排序，确保一致性）
  const bySlug = new Map<string, Category>()
  const seenIds = new Set<string | number>() // 额外保护：防止同一 id 被处理多次
  
  // 先按 id 排序，确保去重时的一致性
  const sortedCategories = [...(categories || [])].sort((a, b) => {
    const idA = String(a.id || '')
    const idB = String(b.id || '')
    return idA.localeCompare(idB)
  })
  
  for (const c of sortedCategories) {
    const slug = (c.slug || '').trim()
    if (!slug) continue
    
    // 【修复】防止同一 id 被处理多次（额外保护）
    if (seenIds.has(c.id)) {
      console.log(`  ⚠️ 跳过重复 id: id=${c.id}, slug=${slug}, name=${c.name}`)
      continue
    }
    
    // 【修复】如果 slug 已存在，跳过（保留第一个）
    if (bySlug.has(slug)) {
      console.log(`  ⚠️ 跳过重复 slug: slug=${slug}, name=${c.name}, id=${c.id} (已存在 id=${bySlug.get(slug)?.id})`)
      continue
    }
    
    bySlug.set(slug, c)
    seenIds.add(c.id)
  }
  const list = Array.from(bySlug.values())
  console.log('[buildNavCategoryGroups] 去重后数量:', list.length, '(输入:', categories?.length ?? 0, ')')

  const part: { slug: string; label: string }[] = []
  const build: { slug: string; label: string }[] = []
  const peripheral: { slug: string; label: string }[] = []

  // 使用 Set 确保每个组内不会有重复的 slug
  const partSlugSet = new Set<string>()
  const buildSlugSet = new Set<string>()
  const peripheralSlugSet = new Set<string>()

  // 【关键修复】确保每个分类只被分配到一个组，且每个组内不会有重复
  for (const c of list) {
    const d = (c.domain || 'part').toString().toLowerCase()
    const nav = DOMAIN_TO_NAV[d] ?? 'computer_parts'
    const item = { slug: c.slug, label: c.name || c.slug }
    
    // 【修复】在 push 之前检查是否已存在，防止重复
    // 同时检查是否已经在其他组中（防止跨组重复）
    const alreadyInPart = partSlugSet.has(item.slug)
    const alreadyInBuild = buildSlugSet.has(item.slug)
    const alreadyInPeripheral = peripheralSlugSet.has(item.slug)
    
    if (nav === 'computer_parts') {
      if (!alreadyInPart && !alreadyInBuild && !alreadyInPeripheral) {
        part.push(item)
        partSlugSet.add(item.slug)
        console.log(`[分配] ${item.label}(${item.slug}) -> computer_parts 组 (id=${c.id}, domain=${c.domain})`)
      } else {
        const inGroups = []
        if (alreadyInPart) inGroups.push('part')
        if (alreadyInBuild) inGroups.push('build')
        if (alreadyInPeripheral) inGroups.push('peripheral')
        console.log(`  ⚠️ 跳过重复项: slug=${item.slug} 已在 [${inGroups.join(', ')}] 组中 (当前尝试分配到 computer_parts, id=${c.id}, domain=${c.domain})`)
      }
    } else if (nav === 'prebuilt') {
      if (!alreadyInPart && !alreadyInBuild && !alreadyInPeripheral) {
        build.push(item)
        buildSlugSet.add(item.slug)
        console.log(`[分配] ${item.label}(${item.slug}) -> prebuilt 组 (id=${c.id}, domain=${c.domain})`)
      } else {
        const inGroups = []
        if (alreadyInPart) inGroups.push('part')
        if (alreadyInBuild) inGroups.push('build')
        if (alreadyInPeripheral) inGroups.push('peripheral')
        console.log(`  ⚠️ 跳过重复项: slug=${item.slug} 已在 [${inGroups.join(', ')}] 组中 (当前尝试分配到 prebuilt, id=${c.id}, domain=${c.domain})`)
      }
    } else {
      if (!alreadyInPart && !alreadyInBuild && !alreadyInPeripheral) {
        peripheral.push(item)
        peripheralSlugSet.add(item.slug)
        console.log(`[分配] ${item.label}(${item.slug}) -> peripherals 组 (id=${c.id}, domain=${c.domain})`)
      } else {
        const inGroups = []
        if (alreadyInPart) inGroups.push('part')
        if (alreadyInBuild) inGroups.push('build')
        if (alreadyInPeripheral) inGroups.push('peripheral')
        console.log(`  ⚠️ 跳过重复项: slug=${item.slug} 已在 [${inGroups.join(', ')}] 组中 (当前尝试分配到 peripherals, id=${c.id}, domain=${c.domain})`)
      }
    }
  }

  // 【诊断日志 Step 2 详细】检查分组内是否有重复（保护性检查）
  const partFinalCheck = new Set<string>()
  const buildFinalCheck = new Set<string>()
  const peripheralFinalCheck = new Set<string>()
  part.forEach(item => {
    if (partFinalCheck.has(item.slug)) console.log(`  ✗ part 组内重复（最终检查）: slug=${item.slug}`)
    partFinalCheck.add(item.slug)
  })
  build.forEach(item => {
    if (buildFinalCheck.has(item.slug)) console.log(`  ✗ build 组内重复（最终检查）: slug=${item.slug}`)
    buildFinalCheck.add(item.slug)
  })
  peripheral.forEach(item => {
    if (peripheralFinalCheck.has(item.slug)) console.log(`  ✗ peripheral 组内重复（最终检查）: slug=${item.slug}`)
    peripheralFinalCheck.add(item.slug)
  })

  build.sort((a, b) => compareBuildSlug(a.slug, b.slug))

  // 【P0 强制唯一化处理】在生成最终 menuData 输出前，按 label（name）强制去重
  // 这是为了保证用户层级的分类唯一性，不论数据来源如何，同一大类内相同名称只能出现一次
  const deduplicateByLabel = (items: { slug: string; label: string }[]): { slug: string; label: string }[] => {
    const seenLabels = new Map<string, { slug: string; label: string }>()
    const result: { slug: string; label: string }[] = []
    
    for (const item of items) {
      const normalizedLabel = (item.label || '').trim()
      if (!normalizedLabel) continue
      
      // 如果 label 已存在，跳过（保留第一次出现的项）
      if (seenLabels.has(normalizedLabel)) {
        const existing = seenLabels.get(normalizedLabel)!
        console.log(`  ⚠️ [强制去重] 跳过重复 label: "${normalizedLabel}" (slug=${item.slug}, 已存在 slug=${existing.slug})`)
        continue
      }
      
      seenLabels.set(normalizedLabel, item)
      result.push(item)
    }
    
    return result
  }

  // 对每个大类执行强制去重
  const partDeduped = deduplicateByLabel(part)
  const buildDeduped = deduplicateByLabel(build)
  const peripheralDeduped = deduplicateByLabel(peripheral)

  // 【STEP 2: 强制校验日志】输出最终菜单数据的唯一性检查
  console.log('[MENU_UNIQUE_CHECK] computer_parts', partDeduped.map(i => i.label))
  console.log('[MENU_UNIQUE_CHECK] prebuilt', buildDeduped.map(i => i.label))
  console.log('[MENU_UNIQUE_CHECK] peripherals', peripheralDeduped.map(i => i.label))
  
  // 验证：检查是否有重复（如果仍有重复，视为修复失败）
  const checkUnique = (items: { slug: string; label: string }[], groupName: string) => {
    const labelCount = new Map<string, number>()
    items.forEach(item => {
      const label = (item.label || '').trim()
      if (label) {
        labelCount.set(label, (labelCount.get(label) || 0) + 1)
      }
    })
    labelCount.forEach((count, label) => {
      if (count > 1) {
        console.error(`  ✗ [唯一性校验失败] ${groupName} 组中 label="${label}" 仍出现 ${count} 次！`)
      }
    })
  }
  checkUnique(partDeduped, 'computer_parts')
  checkUnique(buildDeduped, 'prebuilt')
  checkUnique(peripheralDeduped, 'peripherals')

  const out: NavCategoryGroup[] = []
  // 【修复】只有当组内有数据时才添加到输出
  if (partDeduped.length > 0) {
    out.push({
      domain: 'computer_parts',
      label: NAV_LABELS.computer_parts,
      domainParam: 'part',
      children: partDeduped,
    })
  }
  if (buildDeduped.length > 0) {
    out.push({
      domain: 'prebuilt',
      label: NAV_LABELS.prebuilt,
      domainParam: 'build',
      children: buildDeduped,
    })
  }
  if (peripheralDeduped.length > 0) {
    out.push({
      domain: 'peripherals',
      label: NAV_LABELS.peripherals,
      domainParam: 'peripheral',
      children: peripheralDeduped,
    })
  }

  return out
}

/**
 * 从 /api/categories?for=nav 获取标准导航结构（仅此入口，Header/Sidebar 只准用此函数）
 */
export async function getCategoriesForNavigation(): Promise<NavCategoryGroup[]> {
  const res = await fetch('/api/categories?for=nav', { cache: 'no-store' })
  const json = await res.json()
  if (json?.data && Array.isArray(json.data)) return json.data as NavCategoryGroup[]
  return []
}
