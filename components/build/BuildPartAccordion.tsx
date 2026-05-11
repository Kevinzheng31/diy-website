'use client'

import { useState } from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { BuildConfig, getPartTypeName, type BuildMode } from '@/types/buildConfig'
import { Part, PartType, getPartsByType } from '@/data/parts'
import { formatPriceUSD } from '@/utils/price'
import { Check, Plus, X, Cpu, MonitorDot, CircuitBoard, MemoryStick, HardDrive, Plug, Box, RefreshCw } from 'lucide-react'

export function getPartSectionId(type: PartType): string {
  return `build-part-${type}`
}

interface BuildPartAccordionProps {
  buildConfig: BuildConfig
  buildMode: BuildMode
  onSelectPart: (type: PartType, part: Part | null) => void
  onOpenDrawer: (type: PartType) => void
}

const partTypes: PartType[] = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'case']

const partIcons: Record<PartType, React.ReactNode> = {
  cpu: <Cpu className="h-4 w-4" />,
  gpu: <MonitorDot className="h-4 w-4" />,
  motherboard: <CircuitBoard className="h-4 w-4" />,
  memory: <MemoryStick className="h-4 w-4" />,
  storage: <HardDrive className="h-4 w-4" />,
  psu: <Plug className="h-4 w-4" />,
  case: <Box className="h-4 w-4" />,
}

function getPartKeySpecs(part: Part): string[] {
  const specs: string[] = []

  switch (part.type) {
    case 'cpu':
      if (part.specs.socket) specs.push(part.specs.socket)
      if (part.specs.tdp) specs.push(`${part.specs.tdp}W TDP`)
      break
    case 'gpu':
      if (part.specs.powerDraw || part.specs.wattage) specs.push(`${part.specs.powerDraw || part.specs.wattage}W`)
      if (part.specs.lengthMM || part.specs.length) specs.push(`${part.specs.lengthMM || part.specs.length}mm`)
      break
    case 'motherboard':
      if (part.specs.socket || part.specs.mbSocket) specs.push(part.specs.mbSocket || part.specs.socket || '')
      if (part.specs.formFactor || part.specs.mbFormFactor) {
        const ff = part.specs.mbFormFactor || (typeof part.specs.formFactor === 'string' ? part.specs.formFactor : '')
        if (ff) specs.push(ff)
      }
      break
    case 'memory':
      if (part.specs.capacity) specs.push(`${part.specs.capacity}GB`)
      if (part.specs.speed) specs.push(`${part.specs.speed}MHz`)
      break
    case 'storage':
      if (part.specs.capacityGB) {
        const cap = part.specs.capacityGB >= 1000 ? `${(part.specs.capacityGB / 1000).toFixed(1)}TB` : `${part.specs.capacityGB}GB`
        specs.push(cap)
      }
      if (part.specs.interface) specs.push(part.specs.interface)
      break
    case 'psu':
      if (part.specs.psuWattage || part.specs.wattage) specs.push(`${part.specs.psuWattage || part.specs.wattage}W`)
      if (part.specs.certification) specs.push(part.specs.certification)
      break
    case 'case':
      if (part.specs.maxGPULength || part.specs.maxGpuLength) specs.push(`GPU ${part.specs.maxGPULength || part.specs.maxGpuLength}mm`)
      break
  }

  return specs
}

export default function BuildPartAccordion({ buildConfig, buildMode, onSelectPart, onOpenDrawer }: BuildPartAccordionProps) {
  const [expandedItems, setExpandedItems] = useState<string[]>(['cpu'])
  const isReplaceMode = buildMode === 'replace'

  return (
    <Accordion type="multiple" value={expandedItems} onValueChange={setExpandedItems} className="space-y-3">
      {partTypes.map((type) => {
        const selectedPart = buildConfig[type]
        const availableParts = getPartsByType(type)
        const isSelected = selectedPart !== null
        const sectionId = getPartSectionId(type)

        return (
          <AccordionItem key={type} value={type} id={sectionId} className="border-white/70 bg-card/92">
            <AccordionTrigger className="px-5 py-4 hover:no-underline">
              <div className="flex flex-1 items-center gap-3">
                <div className={`rounded-xl p-2.5 ${isSelected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{partIcons[type]}</div>
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{getPartTypeName(type)}</span>
                    {isSelected ? (
                      <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-100">
                        Selected
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        Empty
                      </Badge>
                    )}
                  </div>
                  {selectedPart && <p className="max-w-[300px] truncate text-sm text-muted-foreground">{selectedPart.name}</p>}
                </div>
                {selectedPart && <span className="mr-2 font-semibold text-primary">{formatPriceUSD(selectedPart.price)}</span>}
              </div>
            </AccordionTrigger>

            <AccordionContent className="px-4 pb-4">
              {selectedPart && (
                <div className="mb-4 flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 p-3.5">
                  <div className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="text-sm font-medium">{selectedPart.name}</p>
                      <p className="text-xs text-muted-foreground">{selectedPart.brand}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">{formatPriceUSD(selectedPart.price)}</span>
                    {!isReplaceMode && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectPart(type, null)
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                    {isReplaceMode && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenDrawer(type)
                        }}
                      >
                        <RefreshCw className="mr-1 h-3.5 w-3" />
                        Replace
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {!isReplaceMode && (
                <>
                  <div className="overflow-hidden rounded-xl border border-border/70">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="w-[40%]">Model</TableHead>
                          <TableHead>Specs</TableHead>
                          <TableHead className="text-right">Price</TableHead>
                          <TableHead className="w-[80px]" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {availableParts.slice(0, 4).map((part) => {
                          const isCurrentSelected = selectedPart?.id === part.id
                          const keySpecs = getPartKeySpecs(part)

                          return (
                            <TableRow key={part.id} className={isCurrentSelected ? 'bg-primary/5' : 'hover:bg-muted/50'}>
                              <TableCell>
                                <div>
                                  <p className={`text-sm font-medium ${isCurrentSelected ? 'text-primary' : ''}`}>{part.name}</p>
                                  <p className="text-xs text-muted-foreground">{part.brand}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {keySpecs.map((spec, i) => (
                                    <Badge key={i} variant="outline" className="text-xs font-normal">
                                      {spec}
                                    </Badge>
                                  ))}
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-semibold">{formatPriceUSD(part.price)}</TableCell>
                              <TableCell>
                                <Button
                                  size="sm"
                                  variant={isCurrentSelected ? 'secondary' : 'default'}
                                  className="h-7 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onSelectPart(type, part)
                                  }}
                                >
                                  {isCurrentSelected ? 'Selected' : 'Choose'}
                                </Button>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {availableParts.length > 4 && (
                    <Button variant="outline" className="mt-3 w-full rounded-full" onClick={() => onOpenDrawer(type)}>
                      <Plus className="mr-2 h-4 w-4" />
                      View all {availableParts.length} options
                    </Button>
                  )}
                </>
              )}

              {isReplaceMode && !selectedPart && (
                <Button variant="outline" className="w-full" onClick={() => onOpenDrawer(type)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Select {getPartTypeName(type)}
                </Button>
              )}
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}
