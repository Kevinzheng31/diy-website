'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Part, PartType } from '@/data/parts'
import { getPartTypeName } from '@/types/buildConfig'
import { formatPriceUSD } from '@/utils/price'
import { Check, Package } from 'lucide-react'

interface PartSelectorDrawerProps {
  open: boolean
  onClose: () => void
  partType: PartType
  selectedPartId: string | null
  availableParts: Part[]
  onSelect: (part: Part) => void
  replaceOnly?: boolean
}

function getKeySpecs(part: Part): string[] {
  const specs: string[] = []

  switch (part.type) {
    case 'cpu':
      if (part.specs.socket) specs.push(`Socket: ${part.specs.socket}`)
      if (part.specs.tdp) specs.push(`TDP: ${part.specs.tdp}W`)
      break
    case 'gpu':
      if (part.specs.powerDraw || part.specs.wattage) specs.push(`Power: ${part.specs.powerDraw || part.specs.wattage}W`)
      if (part.specs.lengthMM || part.specs.length) specs.push(`Length: ${part.specs.lengthMM || part.specs.length}mm`)
      break
    case 'motherboard':
      if (part.specs.mbFormFactor || typeof part.specs.formFactor === 'string') specs.push(`Form: ${part.specs.mbFormFactor || part.specs.formFactor}`)
      if (part.specs.mbMemoryType || part.specs.memoryType) specs.push(`Memory: ${part.specs.mbMemoryType || part.specs.memoryType}`)
      if (part.specs.socket || part.specs.mbSocket) specs.push(`Socket: ${part.specs.mbSocket || part.specs.socket}`)
      break
    case 'memory':
      if (part.specs.capacity) specs.push(`Capacity: ${part.specs.capacity}GB`)
      if (part.specs.speed) specs.push(`Speed: ${part.specs.speed}MHz`)
      if (part.specs.memMemoryType || part.specs.type) specs.push(`Type: ${part.specs.memMemoryType || part.specs.type}`)
      break
    case 'storage':
      if (part.specs.capacityGB) specs.push(`Capacity: ${part.specs.capacityGB >= 1000 ? `${(part.specs.capacityGB / 1000).toFixed(1)}TB` : `${part.specs.capacityGB}GB`}`)
      if (part.specs.interface) specs.push(`Interface: ${part.specs.interface}`)
      break
    case 'psu':
      if (part.specs.psuWattage || part.specs.wattage) specs.push(`Wattage: ${part.specs.psuWattage || part.specs.wattage}W`)
      if (part.specs.certification || part.specs.efficiency) specs.push(`Efficiency: ${part.specs.certification || part.specs.efficiency}`)
      break
    case 'case':
      if (part.specs.caseFormFactor && Array.isArray(part.specs.caseFormFactor)) specs.push(`Supports: ${part.specs.caseFormFactor.join(', ')}`)
      else if (Array.isArray(part.specs.formFactor)) specs.push(`Supports: ${part.specs.formFactor.join(', ')}`)
      if (part.specs.maxGPULength || part.specs.maxGpuLength) specs.push(`GPU length: ${part.specs.maxGPULength || part.specs.maxGpuLength}mm`)
      break
  }

  return specs
}

export default function PartSelectorDrawer({
  open,
  onClose,
  partType,
  selectedPartId,
  availableParts,
  onSelect,
  replaceOnly = false,
}: PartSelectorDrawerProps) {
  const typeName = getPartTypeName(partType)

  const handleSelect = (part: Part) => {
    onSelect(part)
    onClose()
  }

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="flex w-full flex-col border-white/70 bg-white/95 p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border/70 px-6 py-5">
          <SheetTitle className="text-xl">{replaceOnly ? `Replace ${typeName}` : `Select ${typeName}`}</SheetTitle>
          <SheetDescription>
            {replaceOnly ? 'Selecting a new part will replace the current item in this slot.' : `${availableParts.length} options available`}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-3 p-4">
            {availableParts.length === 0 ? (
              <div className="py-12 text-center">
                <Package className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
                <p className="text-muted-foreground">No available parts</p>
              </div>
            ) : (
              availableParts.map((part) => {
                const isSelected = selectedPartId === part.id
                const keySpecs = getKeySpecs(part)

                return (
                  <Card
                    key={part.id}
                    className={`cursor-pointer overflow-hidden border-white/70 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(15,23,42,0.1)] ${
                      isSelected ? 'border-primary ring-2 ring-primary' : 'hover:border-primary/50'
                    }`}
                    onClick={() => handleSelect(part)}
                  >
                    <CardContent className="p-0">
                      <div className="flex">
                        <div className="relative h-32 w-32 flex-shrink-0 bg-muted/40">
                          {part.image ? (
                            <div className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url(${part.image})` }} />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Package className="h-10 w-10 text-muted-foreground" />
                            </div>
                          )}
                          {isSelected && (
                            <div className="absolute left-2 top-2 rounded-full bg-primary p-1 text-primary-foreground">
                              <Check className="h-3 w-3" />
                            </div>
                          )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between p-3">
                          <div>
                            <div className="mb-1 flex items-start justify-between gap-2">
                              <h3 className="line-clamp-2 text-sm font-semibold leading-tight">{part.name}</h3>
                            </div>
                            <p className="mb-2 text-xs text-muted-foreground">{part.brand}</p>

                            {keySpecs.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {keySpecs.slice(0, 3).map((spec, index) => (
                                  <Badge key={index} variant="outline" className="text-xs font-normal">
                                    {spec}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="mt-2 flex items-center justify-between border-t pt-2">
                            <span className="text-lg font-bold text-primary">{formatPriceUSD(part.price)}</span>
                            <Button
                              size="sm"
                              variant={isSelected ? 'secondary' : 'outline'}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelect(part)
                              }}
                            >
                              {isSelected ? 'Selected' : replaceOnly ? 'Replace' : 'Choose'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
