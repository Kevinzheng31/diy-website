export type ProductComponentType =
  | 'CPU'
  | 'GPU'
  | 'Motherboard'
  | 'RAM'
  | 'Storage'
  | 'PSU'
  | 'Case'
  | 'CPU Cooler'
  | 'Monitor'
  | 'Peripheral'
  | 'Build'

export interface ProductRowLike {
  id: string
  name?: string | null
  brand?: string | null
  subtitle?: string | null
  description?: string | null
  domain?: string | null
  type_code?: string | null
  specs?: Record<string, unknown> | null
  component_type?: string | null
  socket?: string | null
  chipset?: string | null
  ram_type?: string | null
  ram_speed?: number | null
  capacity_gb?: number | null
  form_factor?: string | null
  pcie_version?: string | null
  vram_gb?: number | null
  tdp?: number | null
  psu_wattage?: number | null
  performance_score?: number | null
  benchmark_score?: number | null
  value_score?: number | null
  is_latest?: boolean | null
  is_deprecated?: boolean | null
  price_current?: number | null
  price_last_updated?: string | null
  price_source?: string | null
  is_active?: boolean | null
}

export interface EnrichedAiFields {
  component_type?: ProductComponentType
  socket?: string
  chipset?: string
  ram_type?: string
  ram_speed?: number
  capacity_gb?: number
  form_factor?: string
  pcie_version?: string
  vram_gb?: number
  tdp?: number
  psu_wattage?: number
  performance_score?: number
  benchmark_score?: number
  value_score?: number
  is_latest?: boolean
  is_deprecated?: boolean
  price_last_updated?: string
  price_source?: string
}

const TYPE_CODE_TO_COMPONENT: Record<string, ProductComponentType> = {
  cpu: 'CPU',
  gpu: 'GPU',
  motherboard: 'Motherboard',
  mb: 'Motherboard',
  ram: 'RAM',
  memory: 'RAM',
  ssd: 'Storage',
  storage: 'Storage',
  hdd: 'Storage',
  psu: 'PSU',
  'power-supply': 'PSU',
  case: 'Case',
  chassis: 'Case',
  cooler: 'CPU Cooler',
  'cpu-cooler': 'CPU Cooler',
  monitor: 'Monitor',
  build: 'Build',
}

function normalizeText(...parts: Array<string | null | undefined>): string {
  return parts
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function toIntSafe(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value)
  const s = String(value).trim()
  if (!s) return undefined
  const m = s.match(/-?\d+(\.\d+)?/)
  if (!m) return undefined
  const n = Number(m[0])
  if (!Number.isFinite(n)) return undefined
  return Math.round(n)
}

function pickSpecValue(specs: Record<string, unknown> | null | undefined, keys: string[]): unknown {
  if (!specs) return undefined
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(specs, key) && specs[key] !== null && specs[key] !== undefined && specs[key] !== '') {
      return specs[key]
    }
  }
  return undefined
}

export function inferComponentType(product: ProductRowLike): ProductComponentType | undefined {
  const existing = product.component_type?.trim()
  if (existing) {
    const map: Record<string, ProductComponentType> = {
      cpu: 'CPU',
      gpu: 'GPU',
      motherboard: 'Motherboard',
      ram: 'RAM',
      memory: 'RAM',
      storage: 'Storage',
      ssd: 'Storage',
      psu: 'PSU',
      case: 'Case',
      'cpu cooler': 'CPU Cooler',
      monitor: 'Monitor',
      peripheral: 'Peripheral',
      build: 'Build',
    }
    const normalized = map[existing.toLowerCase()]
    if (normalized) return normalized
  }

  const typeCode = (product.type_code || '').toLowerCase().trim()
  if (typeCode && TYPE_CODE_TO_COMPONENT[typeCode]) return TYPE_CODE_TO_COMPONENT[typeCode]

  const domain = (product.domain || '').toLowerCase().trim()
  if (domain === 'build' || domain === 'builds') return 'Build'
  if (domain === 'peripheral' || domain === 'peripherals') return 'Peripheral'

  const text = normalizeText(product.name, product.subtitle, product.description)
  if (!text) return undefined

  if (/\b(rtx|gtx|geforce|radeon|arc)\b/.test(text) || /\brx\s?\d{4}\b/.test(text)) return 'GPU'
  if (/\b(ryzen|threadripper|intel core|core i[3579]|pentium|celeron)\b/.test(text)) return 'CPU'
  if (/\b(motherboard|mainboard|chipset|x670|x870|b650|b760|z790|z890)\b/.test(text)) return 'Motherboard'
  if (/\b(ddr4|ddr5|ram kit|memory kit|udimm|sodimm)\b/.test(text)) return 'RAM'
  if (/\b(ssd|nvme|m\.2|pcie 4\.0|pcie 5\.0|sata ssd)\b/.test(text)) return 'Storage'
  if (/\b(psu|power supply|80\+|atx3\.0|atx 3\.0)\b/.test(text)) return 'PSU'
  if (/\b(case|chassis|mid tower|full tower|mini-itx case)\b/.test(text)) return 'Case'
  if (/\b(cooler|aio|liquid cooler|air cooler|radiator)\b/.test(text)) return 'CPU Cooler'
  if (/\b(monitor|ips|oled|144hz|240hz|4k)\b/.test(text)) return 'Monitor'
  return undefined
}

function inferSocketFromText(text: string): string | undefined {
  if (/\bam5\b/.test(text)) return 'AM5'
  if (/\bam4\b/.test(text)) return 'AM4'
  if (/\blga\s?1851\b/.test(text)) return 'LGA1851'
  if (/\blga\s?1700\b/.test(text)) return 'LGA1700'
  if (/\blga\s?1200\b/.test(text)) return 'LGA1200'
  if (/\blga\s?1151\b/.test(text)) return 'LGA1151'
  return undefined
}

function inferChipsetFromText(text: string): string | undefined {
  const m = text.match(/\b(x870e?|x670e?|b650e?|b760|z790|z890|h610|a620)\b/i)
  return m ? m[1].toUpperCase() : undefined
}

function inferRamTypeFromText(text: string): string | undefined {
  if (/\bddr5\b/i.test(text)) return 'DDR5'
  if (/\bddr4\b/i.test(text)) return 'DDR4'
  return undefined
}

function inferRamSpeedFromText(text: string): number | undefined {
  const m = text.match(/\b(4[0-9]{3}|5[0-9]{3}|6[0-9]{3}|7[0-9]{3}|8[0-9]{3})\b/)
  if (!m) return undefined
  const speed = Number(m[1])
  if (!Number.isFinite(speed) || speed < 3000 || speed > 9000) return undefined
  return speed
}

function inferCapacityFromText(text: string, componentType?: ProductComponentType): number | undefined {
  const multiGb = text.match(/\b(\d{1,3})\s*[x×]\s*(\d{1,3})\s*gb\b/i)
  if (multiGb) {
    const total = Number(multiGb[1]) * Number(multiGb[2])
    if (Number.isFinite(total)) return total
  }

  const tb = text.match(/\b(\d{1,2})\s*tb\b/i)
  if (tb && (componentType === 'Storage' || /\bssd|nvme|m\.2|hdd\b/i.test(text))) {
    const gb = Number(tb[1]) * 1000
    if (Number.isFinite(gb)) return gb
  }

  const gb = text.match(/\b(\d{1,3})\s*gb\b/i)
  if (gb) {
    const val = Number(gb[1])
    if (Number.isFinite(val)) return val
  }
  return undefined
}

function inferPsuWattageFromText(text: string): number | undefined {
  const m = text.match(/\b(\d{3,4})\s*w\b/i)
  if (!m) return undefined
  const watt = Number(m[1])
  if (!Number.isFinite(watt) || watt < 300 || watt > 2000) return undefined
  return watt
}

function inferVramFromText(text: string): number | undefined {
  const m = text.match(/\b(6|8|10|12|16|20|24)\s*gb\s*(gddr|vram)?\b/i)
  if (m) return Number(m[1])
  if (/\brtx\s?4070\b/i.test(text)) return 12
  if (/\brtx\s?4060\b/i.test(text)) return 8
  if (/\brx\s?7600\b/i.test(text)) return 8
  if (/\brx\s?7700\b/i.test(text)) return 12
  if (/\brx\s?7800\b/i.test(text)) return 16
  return undefined
}

function inferTdpFromText(text: string, componentType?: ProductComponentType): number | undefined {
  const m = text.match(/\b(\d{2,3})\s*w(?:\s*tdp)?\b/i)
  if (m) {
    const n = Number(m[1])
    if (Number.isFinite(n) && n >= 35 && n <= 600) return n
  }
  if (componentType === 'CPU') {
    if (/\b(ryzen 9|core i9)\b/i.test(text)) return 170
    if (/\b(ryzen 7|core i7)\b/i.test(text)) return 125
    if (/\b(ryzen 5|core i5)\b/i.test(text)) return 95
  }
  if (componentType === 'GPU') {
    if (/\brtx\s?4090|rtx\s?5090\b/i.test(text)) return 450
    if (/\brtx\s?4080|rtx\s?5080\b/i.test(text)) return 320
    if (/\brtx\s?4070|rtx\s?5070\b/i.test(text)) return 220
    if (/\brx\s?7900\b/i.test(text)) return 300
    if (/\brx\s?7800\b/i.test(text)) return 260
    if (/\brx\s?7600\b/i.test(text)) return 180
  }
  return undefined
}

function inferPerformanceScore(product: ProductRowLike, componentType?: ProductComponentType): number | undefined {
  const text = normalizeText(product.name, product.subtitle, product.description)
  if (!componentType) return undefined

  if (componentType === 'CPU') {
    if (/\bx3d\b/.test(text)) return 95
    if (/\b(ryzen 9|core i9)\b/.test(text)) return 90
    if (/\b(ryzen 7|core i7)\b/.test(text)) return 80
    if (/\b(ryzen 5|core i5)\b/.test(text)) return 68
    if (/\b(ryzen 3|core i3)\b/.test(text)) return 55
    return 60
  }

  if (componentType === 'GPU') {
    if (/\brtx\s?5090|rtx\s?4090\b/.test(text)) return 98
    if (/\brtx\s?5080|rtx\s?4080|rx\s?7900\b/.test(text)) return 90
    if (/\brtx\s?5070|rtx\s?4070|rx\s?7800\b/.test(text)) return 80
    if (/\brtx\s?5060|rtx\s?4060|rx\s?7700|rx\s?7600\b/.test(text)) return 68
    if (/\bgtx\b|rtx\s?20\b/.test(text)) return 45
    return 62
  }

  if (componentType === 'Motherboard') {
    if (/\bx870|z890\b/.test(text)) return 88
    if (/\bx670|z790\b/.test(text)) return 80
    if (/\bb650|b760\b/.test(text)) return 70
    return 62
  }

  if (componentType === 'RAM') {
    const cap = product.capacity_gb ?? inferCapacityFromText(text, componentType) ?? 16
    const speed = product.ram_speed ?? inferRamSpeedFromText(text) ?? 5600
    return Math.min(95, Math.round(35 + cap * 0.5 + (speed - 3200) / 80))
  }

  if (componentType === 'Storage') {
    const cap = product.capacity_gb ?? inferCapacityFromText(text, componentType) ?? 1000
    const isNvme = /\bnvme|pcie 4\.0|pcie 5\.0|m\.2\b/.test(text)
    return Math.min(92, Math.round((isNvme ? 65 : 50) + cap / 1000 * 8))
  }

  if (componentType === 'PSU') {
    const watt = product.psu_wattage ?? inferPsuWattageFromText(text) ?? 650
    return Math.min(90, Math.round(45 + (watt - 500) / 15))
  }

  if (componentType === 'Case' || componentType === 'CPU Cooler') return 58
  if (componentType === 'Monitor') return 65
  if (componentType === 'Peripheral') return 50
  return 55
}

function inferDeprecatedAndLatest(product: ProductRowLike, componentType?: ProductComponentType): { isDeprecated?: boolean; isLatest?: boolean } {
  const text = normalizeText(product.name, product.subtitle, product.description)
  const deprecatedPatterns = [
    /\bgtx\s?(9|10)\d{2}\b/,
    /\brtx\s?20\d{2}\b/,
    /\bryzen\s[35]\s[12]\d{3}\b/,
    /\bcore i[3579]-[67]\d{3}\b/,
    /\bddr3\b/,
    /\blga\s?1151\b/,
  ]

  const latestPatterns = [
    /\bryzen\s(7|9)\s9\d{3}\b/,
    /\bryzen\s[3579]\s7\d{3}\b/,
    /\bcore (ultra|i[3579]-1[34]\d{3})\b/,
    /\brtx\s?50\d{2}\b/,
    /\brx\s?(7|8|9)\d{3}\b/,
    /\bddr5\b/,
    /\bx870|z890|z790|b650|b760\b/,
  ]

  const isDeprecated = deprecatedPatterns.some((p) => p.test(text))
  const isLatest = !isDeprecated && latestPatterns.some((p) => p.test(text))

  if (componentType === 'Peripheral' || componentType === 'Monitor' || componentType === 'Build') {
    return {
      isDeprecated: false,
      isLatest: true,
    }
  }

  return { isDeprecated, isLatest: isLatest || !isDeprecated }
}

export function enrichProductForAi(product: ProductRowLike, nowIso = new Date().toISOString()): EnrichedAiFields {
  const text = normalizeText(product.name, product.subtitle, product.description)
  const specs = product.specs ?? {}

  const componentType = inferComponentType(product)

  const socketFromSpecs = String(pickSpecValue(specs, ['socket', 'cpu_socket']) ?? '').trim()
  const chipsetFromSpecs = String(pickSpecValue(specs, ['chipset', 'mb_chipset']) ?? '').trim()
  const ramTypeFromSpecs = String(pickSpecValue(specs, ['ram_type', 'memory_type', 'ddr']) ?? '').trim()
  const formFactorFromSpecs = String(pickSpecValue(specs, ['form_factor', 'size']) ?? '').trim()
  const pcieFromSpecs = String(pickSpecValue(specs, ['pcie_version', 'pcie']) ?? '').trim()

  const socket = (product.socket && product.socket.trim()) || socketFromSpecs || inferSocketFromText(text)
  const chipset = (product.chipset && product.chipset.trim()) || chipsetFromSpecs || inferChipsetFromText(text)
  const ramType = (product.ram_type && product.ram_type.trim()) || ramTypeFromSpecs || inferRamTypeFromText(text)
  const ramSpeed = product.ram_speed ?? toIntSafe(pickSpecValue(specs, ['ram_speed', 'memory_speed', 'speed_mhz'])) ?? inferRamSpeedFromText(text)
  const capacityGb = product.capacity_gb ?? toIntSafe(pickSpecValue(specs, ['capacity_gb', 'capacity', 'size_gb'])) ?? inferCapacityFromText(text, componentType)
  const formFactor = (product.form_factor && product.form_factor.trim()) || formFactorFromSpecs || undefined
  const pcieVersionRaw = (product.pcie_version && product.pcie_version.trim()) || pcieFromSpecs || undefined
  const pcieVersion = pcieVersionRaw || (() => {
    const m = text.match(/\bpcie\s*(\d(?:\.\d)?)\b/i)
    return m ? `PCIe ${m[1]}` : undefined
  })()
  const vramGb = product.vram_gb ?? toIntSafe(pickSpecValue(specs, ['vram_gb', 'vram'])) ?? inferVramFromText(text)
  const tdp = product.tdp ?? toIntSafe(pickSpecValue(specs, ['tdp', 'power_draw_w'])) ?? inferTdpFromText(text, componentType)
  const psuWattage =
    product.psu_wattage ??
    toIntSafe(pickSpecValue(specs, ['psu_wattage', 'wattage', 'power_w'])) ??
    inferPsuWattageFromText(text)

  const performanceScore = product.performance_score ?? inferPerformanceScore(
    {
      ...product,
      capacity_gb: capacityGb ?? product.capacity_gb,
      ram_speed: ramSpeed ?? product.ram_speed,
      psu_wattage: psuWattage ?? product.psu_wattage,
    },
    componentType
  )

  const benchmarkScore =
    product.benchmark_score ?? (performanceScore ? Math.round(performanceScore * 100) : undefined)

  const price = product.price_current ?? undefined
  const valueScore =
    product.value_score ??
    (performanceScore && price && price > 0 ? Number((performanceScore / price).toFixed(4)) : undefined)

  const flags = inferDeprecatedAndLatest(product, componentType)

  return {
    component_type: componentType,
    socket: socket || undefined,
    chipset: chipset || undefined,
    ram_type: ramType || undefined,
    ram_speed: ramSpeed,
    capacity_gb: capacityGb,
    form_factor: formFactor || undefined,
    pcie_version: pcieVersion || undefined,
    vram_gb: vramGb,
    tdp,
    psu_wattage: psuWattage,
    performance_score: performanceScore,
    benchmark_score: benchmarkScore,
    value_score: valueScore,
    is_latest: product.is_latest ?? flags.isLatest,
    is_deprecated: product.is_deprecated ?? flags.isDeprecated,
    price_last_updated: product.price_last_updated ?? nowIso,
    price_source: product.price_source ?? 'internal',
  }
}

export function budgetFromUserInput(userInput: string): number | null {
  const text = userInput.toLowerCase()
  const m = text.match(/(?:\$|usd|预算|budget)?\s*([1-9]\d{2,5})(?:\s*(usd|刀|美元|rmb|元))?/i)
  if (!m) return null
  const value = Number(m[1])
  if (!Number.isFinite(value) || value <= 0) return null
  return value
}
