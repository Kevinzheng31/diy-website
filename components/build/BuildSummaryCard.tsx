'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BuildConfig, getPartTypeName } from '@/types/buildConfig'
import { PartType } from '@/data/parts'

interface BuildSummaryCardProps {
  buildConfig: BuildConfig
}

const partTypes: PartType[] = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'case']

// 获取配件的关键规格显示
function getPartSummary(config: BuildConfig, type: PartType): string {
  const part = config[type]
  if (!part) return '—'

  switch (type) {
    case 'cpu':
      return part.name
    case 'gpu':
      return part.name
    case 'motherboard':
      return part.name
    case 'memory':
      if (part.specs.capacity) {
        return `${part.specs.capacity}GB ${part.specs.memMemoryType || part.specs.type || ''}`
      }
      return part.name
    case 'storage':
      if (part.specs.capacityGB) {
        const capacity = part.specs.capacityGB >= 1000 
          ? `${(part.specs.capacityGB / 1000).toFixed(1)}TB` 
          : `${part.specs.capacityGB}GB`
        return `${capacity} ${part.specs.interface || ''}`
      }
      return part.name
    case 'psu':
      if (part.specs.psuWattage || part.specs.wattage) {
        return `${part.specs.psuWattage || part.specs.wattage}W ${part.specs.certification || ''}`
      }
      return part.name
    case 'case':
      return part.name
    default:
      return part.name
  }
}

export default function BuildSummaryCard({ buildConfig }: BuildSummaryCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">配置摘要</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {partTypes.map(type => {
          const summary = getPartSummary(buildConfig, type)
          const isSelected = buildConfig[type] !== null

          return (
            <div key={type} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
              <span className="text-sm text-muted-foreground">
                {getPartTypeName(type)}
              </span>
              <span className={`text-sm font-medium truncate max-w-[180px] text-right ${
                isSelected ? 'text-foreground' : 'text-muted-foreground/50'
              }`}>
                {summary}
              </span>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
