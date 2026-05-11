'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BuildConfig, getPartTypeName } from '@/types/buildConfig'
import { PartType } from '@/data/parts'

interface BuildSummaryCardProps {
  buildConfig: BuildConfig
}

const partTypes: PartType[] = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'case']

function getPartSummary(config: BuildConfig, type: PartType): string {
  const part = config[type]
  if (!part) return '--'

  switch (type) {
    case 'memory':
      if (part.specs.capacity) {
        return `${part.specs.capacity}GB ${part.specs.memMemoryType || part.specs.type || ''}`.trim()
      }
      return part.name
    case 'storage':
      if (part.specs.capacityGB) {
        const capacity =
          part.specs.capacityGB >= 1000 ? `${(part.specs.capacityGB / 1000).toFixed(1)}TB` : `${part.specs.capacityGB}GB`
        return `${capacity} ${part.specs.interface || ''}`.trim()
      }
      return part.name
    case 'psu':
      if (part.specs.psuWattage || part.specs.wattage) {
        return `${part.specs.psuWattage || part.specs.wattage}W ${part.specs.certification || ''}`.trim()
      }
      return part.name
    default:
      return part.name
  }
}

export default function BuildSummaryCard({ buildConfig }: BuildSummaryCardProps) {
  return (
    <Card className="border-white/70 bg-white/88 shadow-[0_12px_28px_rgba(15,23,42,0.08)]">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Configuration Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {partTypes.map((type) => {
          const summary = getPartSummary(buildConfig, type)
          const isSelected = buildConfig[type] !== null

          return (
            <div key={type} className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
              <span className="text-sm text-muted-foreground">{getPartTypeName(type)}</span>
              <span className={`max-w-[180px] truncate text-right text-sm font-medium ${isSelected ? 'text-foreground' : 'text-muted-foreground/50'}`}>
                {summary}
              </span>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
