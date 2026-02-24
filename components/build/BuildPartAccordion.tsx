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

/** 配件类型对应的锚点 ID，用于替换模式下滚动到选择区 */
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

// 配件类型对应的图标
const partIcons: Record<PartType, React.ReactNode> = {
  cpu: <Cpu className="h-4 w-4" />,
  gpu: <MonitorDot className="h-4 w-4" />,
  motherboard: <CircuitBoard className="h-4 w-4" />,
  memory: <MemoryStick className="h-4 w-4" />,
  storage: <HardDrive className="h-4 w-4" />,
  psu: <Plug className="h-4 w-4" />,
  case: <Box className="h-4 w-4" />
}

// 获取配件的关键规格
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
        const cap = part.specs.capacityGB >= 1000 
          ? `${(part.specs.capacityGB / 1000).toFixed(1)}TB` 
          : `${part.specs.capacityGB}GB`
        specs.push(cap)
      }
      if (part.specs.interface) specs.push(part.specs.interface)
      break
    case 'psu':
      if (part.specs.psuWattage || part.specs.wattage) specs.push(`${part.specs.psuWattage || part.specs.wattage}W`)
      if (part.specs.certification) specs.push(part.specs.certification)
      break
    case 'case':
      if (part.specs.maxGPULength || part.specs.maxGpuLength) {
        specs.push(`最大${part.specs.maxGPULength || part.specs.maxGpuLength}mm显卡`)
      }
      break
  }
  
  return specs
}

export default function BuildPartAccordion({ 
  buildConfig, 
  buildMode,
  onSelectPart,
  onOpenDrawer 
}: BuildPartAccordionProps) {
  const [expandedItems, setExpandedItems] = useState<string[]>(['cpu'])
  const isReplaceMode = buildMode === 'replace'

  return (
    <Accordion 
      type="multiple" 
      value={expandedItems} 
      onValueChange={setExpandedItems}
      className="space-y-2"
    >
      {partTypes.map(type => {
        const selectedPart = buildConfig[type]
        const availableParts = getPartsByType(type)
        const isSelected = selectedPart !== null
        const sectionId = getPartSectionId(type)

        return (
          <AccordionItem key={type} value={type} id={sectionId} className="bg-card">
            <AccordionTrigger className="hover:no-underline px-4">
              <div className="flex items-center gap-3 flex-1">
                <div className={`p-2 rounded-md ${isSelected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {partIcons[type]}
                </div>
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{getPartTypeName(type)}</span>
                    {isSelected ? (
                      <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-100">
                        已选
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        未选
                      </Badge>
                    )}
                  </div>
                  {selectedPart && (
                    <p className="text-sm text-muted-foreground truncate max-w-[300px]">
                      {selectedPart.name}
                    </p>
                  )}
                </div>
                {selectedPart && (
                  <span className="font-semibold text-primary mr-2">
                    {formatPriceUSD(selectedPart.price)}
                  </span>
                )}
              </div>
            </AccordionTrigger>
            
            <AccordionContent className="px-4 pb-4">
              {/* 当前选择 */}
              {selectedPart && (
                <div className="mb-4 p-3 rounded-lg border bg-muted/30 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium text-sm">{selectedPart.name}</p>
                      <p className="text-xs text-muted-foreground">{selectedPart.brand}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">
                      {formatPriceUSD(selectedPart.price)}
                    </span>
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
                        <RefreshCw className="h-3.5 w-3 mr-1" />
                        更换
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* 替换模式下不展示“选择/查看全部”，仅通过“更换”进入 Drawer */}
              {!isReplaceMode && (
                <>
                  {/* 可选配件列表 */}
                  <div className="rounded-lg border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="w-[40%]">型号</TableHead>
                          <TableHead>规格</TableHead>
                          <TableHead className="text-right">价格</TableHead>
                          <TableHead className="w-[80px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {availableParts.slice(0, 4).map(part => {
                          const isCurrentSelected = selectedPart?.id === part.id
                          const keySpecs = getPartKeySpecs(part)

                          return (
                            <TableRow 
                              key={part.id}
                              className={isCurrentSelected ? 'bg-primary/5' : 'hover:bg-muted/50'}
                            >
                              <TableCell>
                                <div>
                                  <p className={`font-medium text-sm ${isCurrentSelected ? 'text-primary' : ''}`}>
                                    {part.name}
                                  </p>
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
                              <TableCell className="text-right font-semibold">
                                {formatPriceUSD(part.price)}
                              </TableCell>
                              <TableCell>
                                <Button
                                  size="sm"
                                  variant={isCurrentSelected ? "secondary" : "default"}
                                  className="h-7 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onSelectPart(type, part)
                                  }}
                                >
                                  {isCurrentSelected ? '已选' : '选择'}
                                </Button>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* 查看更多按钮 */}
                  {availableParts.length > 4 && (
                    <Button
                      variant="outline"
                      className="w-full mt-3"
                      onClick={() => onOpenDrawer(type)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      查看全部 {availableParts.length} 个选项
                    </Button>
                  )}
                </>
              )}
              {/* 替换模式且未选配件时，仍提供“选择”入口以补选 */}
              {isReplaceMode && !selectedPart && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => onOpenDrawer(type)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  选择{getPartTypeName(type)}
                </Button>
              )}
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}
