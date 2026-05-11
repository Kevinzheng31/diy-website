import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { budgetFromUserInput, enrichProductForAi, type ProductComponentType, type ProductRowLike } from '../../../../lib/ai/productAiEnrichment'

type BudgetRelation = 'below' | 'close' | 'above'
type BuildFocus = '极致性能' | '平衡推荐' | '性价比优先'

interface BuildPart {
  type: string
  name: string
  brand: string
  quantity: number
  color: string
  unit_price: number
  total_price: number
  note: string
}

interface BuildPlan {
  title: string
  focus: BuildFocus
  summary: string
  subtotal: number
  budget_relation: BudgetRelation
  total_price_realtime: number
  value_score: number
  recommendation_reason: string
  market_last_updated: string
  parts: BuildPart[]
}

interface Candidate extends ProductRowLike {
  component_type?: ProductComponentType
  socket?: string
  ram_type?: string
  tdp?: number
  psu_wattage?: number
  performance_score?: number
  value_score?: number
  price_current?: number
  is_latest?: boolean
  is_deprecated?: boolean
  price_last_updated?: string
}

const REQUIRED_COMPONENTS: ProductComponentType[] = ['CPU', 'GPU', 'Motherboard', 'RAM', 'Storage', 'PSU']
const OPTIONAL_COMPONENTS: ProductComponentType[] = ['Case', 'CPU Cooler']

const FOCUS_WEIGHT: Record<BuildFocus, { perf: number; value: number; latestBias: number }> = {
  极致性能: { perf: 0.85, value: 0.15, latestBias: 8 },
  平衡推荐: { perf: 0.6, value: 0.4, latestBias: 5 },
  性价比优先: { perf: 0.35, value: 0.65, latestBias: 2 },
}

function safePrice(v: unknown): number {
  const n = Number(v ?? 0)
  if (!Number.isFinite(n) || n < 0) return 0
  return n
}

function normalizeValueScore(v: number | null | undefined): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return 0
  return v
}

function scoreForFocus(item: Candidate, focus: BuildFocus): number {
  const w = FOCUS_WEIGHT[focus]
  const perf = item.performance_score ?? 0
  const value = normalizeValueScore(item.value_score) * 100
  const latest = item.is_latest ? w.latestBias : 0
  return perf * w.perf + value * w.value + latest
}

function budgetRelation(subtotal: number, budget: number | null): BudgetRelation {
  if (!budget || budget <= 0) return 'close'
  if (subtotal < budget * 0.9) return 'below'
  if (subtotal > budget * 1.1) return 'above'
  return 'close'
}

function compatibilityReason(cpu: Candidate, board: Candidate, ram: Candidate, psu: Candidate, gpu: Candidate): string | null {
  if (cpu.socket && board.socket && cpu.socket !== board.socket) {
    return `CPU 插槽 ${cpu.socket} 与主板插槽 ${board.socket} 不匹配`
  }
  if (board.ram_type && ram.ram_type && board.ram_type !== ram.ram_type) {
    return `主板内存类型 ${board.ram_type} 与内存类型 ${ram.ram_type} 不匹配`
  }
  const cpuTdp = cpu.tdp ?? 120
  const gpuTdp = gpu.tdp ?? 220
  const requiredPsu = Math.ceil((cpuTdp + gpuTdp + 150) * 1.2)
  if ((psu.psu_wattage ?? 0) < requiredPsu) {
    return `电源额定 ${psu.psu_wattage ?? 0}W，低于建议 ${requiredPsu}W`
  }
  return null
}

function toPart(type: string, item: Candidate, note: string): BuildPart {
  const unit = safePrice(item.price_current)
  return {
    type,
    name: item.name || 'Unknown',
    brand: item.brand || 'Unknown',
    quantity: 1,
    color: 'standard',
    unit_price: unit,
    total_price: unit,
    note,
  }
}

function pickOptional(pool: Candidate[], focus: BuildFocus): Candidate | null {
  if (!pool.length) return null
  const sorted = [...pool].sort((a, b) => scoreForFocus(b, focus) - scoreForFocus(a, focus))
  return sorted[0] ?? null
}

function generateOneBuild(allByType: Map<ProductComponentType, Candidate[]>, focus: BuildFocus, budget: number | null): BuildPlan | null {
  const cpuPool = allByType.get('CPU') ?? []
  const gpuPool = allByType.get('GPU') ?? []
  const boardPool = allByType.get('Motherboard') ?? []
  const ramPool = allByType.get('RAM') ?? []
  const storagePool = allByType.get('Storage') ?? []
  const psuPool = allByType.get('PSU') ?? []
  if (!cpuPool.length || !gpuPool.length || !boardPool.length || !ramPool.length || !storagePool.length || !psuPool.length) {
    return null
  }

  const cpus = [...cpuPool].sort((a, b) => scoreForFocus(b, focus) - scoreForFocus(a, focus)).slice(0, 12)
  const gpus = [...gpuPool].sort((a, b) => scoreForFocus(b, focus) - scoreForFocus(a, focus)).slice(0, 12)

  for (const cpu of cpus) {
    const boards = boardPool
      .filter((mb) => !cpu.socket || !mb.socket || cpu.socket === mb.socket)
      .sort((a, b) => scoreForFocus(b, focus) - scoreForFocus(a, focus))
      .slice(0, 12)

    for (const board of boards) {
      const rams = ramPool
        .filter((ram) => !board.ram_type || !ram.ram_type || board.ram_type === ram.ram_type)
        .sort((a, b) => scoreForFocus(b, focus) - scoreForFocus(a, focus))
        .slice(0, 12)

      for (const ram of rams) {
        const storage = [...storagePool].sort((a, b) => scoreForFocus(b, focus) - scoreForFocus(a, focus))[0]
        if (!storage) continue

        for (const gpu of gpus) {
          const cpuTdp = cpu.tdp ?? 120
          const gpuTdp = gpu.tdp ?? 220
          const requiredPsu = Math.ceil((cpuTdp + gpuTdp + 150) * 1.2)
          const psu = psuPool
            .filter((p) => (p.psu_wattage ?? 0) >= requiredPsu)
            .sort((a, b) => scoreForFocus(b, focus) - scoreForFocus(a, focus))[0]

          if (!psu) continue

          const mismatch = compatibilityReason(cpu, board, ram, psu, gpu)
          if (mismatch) continue

          const optionalCase = pickOptional(allByType.get('Case') ?? [], focus)
          const optionalCooler = pickOptional(allByType.get('CPU Cooler') ?? [], focus)

          const parts: BuildPart[] = [
            toPart('CPU', cpu, `性能评分 ${cpu.performance_score ?? 0}，适配 ${cpu.socket || '主流平台'}`),
            optionalCooler ? toPart('CPU Cooler', optionalCooler, '补充散热，保障稳定') : null,
            toPart('Motherboard', board, `与 CPU 插槽匹配 (${board.socket || 'N/A'})`),
            toPart('RAM', ram, `内存类型 ${ram.ram_type || '主流'}，性能与容量平衡`),
            toPart('GPU', gpu, `性能评分 ${gpu.performance_score ?? 0}，图形性能核心`),
            toPart('Storage', storage, '高速存储，兼顾容量与加载速度'),
            toPart('PSU', psu, `额定 ${psu.psu_wattage ?? 0}W，满足整机功耗余量`),
            optionalCase ? toPart('Case', optionalCase, '机箱兼容主流主板与显卡') : null,
          ].filter(Boolean) as BuildPart[]

          const subtotal = Number(parts.reduce((s, p) => s + p.total_price, 0).toFixed(2))
          const totalPerf = parts.reduce((s, p) => s + (p.type === 'CPU Cooler' || p.type === 'Case' ? 0 : 1), 0)
          const avgValueScore = Number(
            (
              [cpu, board, ram, gpu, storage, psu].reduce((s, p) => s + normalizeValueScore(p.value_score), 0) /
              6
            ).toFixed(4)
          )
          const latestTs = [cpu, board, ram, gpu, storage, psu]
            .map((p) => p.price_last_updated)
            .filter(Boolean)
            .sort()
            .reverse()[0] || new Date().toISOString()

          return {
            title: `${focus}方案`,
            focus,
            summary: `基于实时商品数据生成，已校验 CPU/主板、内存类型与电源功耗余量。`,
            subtotal,
            budget_relation: budgetRelation(subtotal, budget),
            total_price_realtime: subtotal,
            value_score: avgValueScore,
            recommendation_reason: `${focus}策略下综合评分最佳，核心配件平均性价比 ${avgValueScore}。`,
            market_last_updated: latestTs,
            parts,
          }
        }
      }
    }
  }
  return null
}

function createSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL')
  const key = serviceKey || anonKey
  if (!key) throw new Error('Missing Supabase key')
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const userInput = typeof body?.userInput === 'string' ? body.userInput.trim() : ''
    if (!userInput) {
      return NextResponse.json({ data: null, error: '请输入装机需求' }, { status: 400 })
    }

    const supabase = createSupabaseAdmin()
    const { data, error } = await supabase
      .from('products')
      .select(`
        id,name,brand,subtitle,description,domain,type_code,specs,
        component_type,socket,chipset,ram_type,ram_speed,capacity_gb,form_factor,pcie_version,vram_gb,tdp,psu_wattage,
        performance_score,benchmark_score,value_score,is_latest,is_deprecated,
        price_current,price_last_updated,price_source,is_active
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(6000)

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 500 })
    }

    const normalized: Candidate[] = (data || [])
      .map((row) => {
        const enriched = enrichProductForAi(row as ProductRowLike)
        return {
          ...(row as ProductRowLike),
          ...enriched,
          price_current: safePrice((row as ProductRowLike).price_current),
        } as Candidate
      })
      .filter((row) => row.is_active !== false)
      .filter((row) => row.is_deprecated !== true)
      .filter((row) => (row.performance_score ?? 0) > 0)
      .filter((row) => (row.price_current ?? 0) > 0)

    const byType = new Map<ProductComponentType, Candidate[]>()
    for (const item of normalized) {
      const type = item.component_type
      if (!type) continue
      if (!byType.has(type)) byType.set(type, [])
      byType.get(type)!.push(item)
    }

    const missing = REQUIRED_COMPONENTS.filter((type) => !(byType.get(type)?.length))
    if (missing.length > 0) {
      return NextResponse.json(
        { data: null, error: `缺少可用硬件品类: ${missing.join(', ')}` },
        { status: 500 }
      )
    }

    const budget = budgetFromUserInput(userInput)

    const builds = (['极致性能', '平衡推荐', '性价比优先'] as BuildFocus[])
      .map((focus) => generateOneBuild(byType, focus, budget))
      .filter(Boolean) as BuildPlan[]

    if (builds.length === 0) {
      return NextResponse.json({ data: null, error: '未生成有效配置，请先执行 AI 字段回填脚本' }, { status: 500 })
    }

    return NextResponse.json({
      data: { builds },
      error: null,
    })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'AI 服务异常'
    return NextResponse.json({ data: null, error: msg }, { status: 500 })
  }
}
