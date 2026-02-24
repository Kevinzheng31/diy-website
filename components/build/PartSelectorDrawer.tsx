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
  /** 替换模式：仅用于更换配件，选择后由父组件弹确认并替换，不允许 addToCart */
  replaceOnly?: boolean
}

// 获取配件的关键规格显示
function getKeySpecs(part: Part): string[] {
  const specs: string[] = []
  
  switch (part.type) {
    case 'cpu':
      if (part.specs.socket) specs.push(`插槽: ${part.specs.socket}`)
      if (part.specs.tdp) specs.push(`TDP: ${part.specs.tdp}W`)
      break
    case 'gpu':
      if (part.specs.powerDraw || part.specs.wattage) specs.push(`功耗: ${part.specs.powerDraw || part.specs.wattage}W`)
      if (part.specs.lengthMM || part.specs.length) specs.push(`长度: ${part.specs.lengthMM || part.specs.length}mm`)
      break
    case 'motherboard':
      if (part.specs.mbFormFactor || typeof part.specs.formFactor === 'string') {
        specs.push(`尺寸: ${part.specs.mbFormFactor || part.specs.formFactor}`)
      }
      if (part.specs.mbMemoryType || part.specs.memoryType) specs.push(`内存: ${part.specs.mbMemoryType || part.specs.memoryType}`)
      if (part.specs.socket || part.specs.mbSocket) specs.push(`插槽: ${part.specs.mbSocket || part.specs.socket}`)
      break
    case 'memory':
      if (part.specs.capacity) specs.push(`容量: ${part.specs.capacity}GB`)
      if (part.specs.speed) specs.push(`频率: ${part.specs.speed}MHz`)
      if (part.specs.memMemoryType || part.specs.type) specs.push(`类型: ${part.specs.memMemoryType || part.specs.type}`)
      break
    case 'storage':
      if (part.specs.capacityGB) {
        const capacity = part.specs.capacityGB >= 1000 
          ? `${(part.specs.capacityGB / 1000).toFixed(1)}TB` 
          : `${part.specs.capacityGB}GB`
        specs.push(`容量: ${capacity}`)
      }
      if (part.specs.interface) specs.push(`接口: ${part.specs.interface}`)
      break
    case 'psu':
      if (part.specs.psuWattage || part.specs.wattage) specs.push(`功率: ${part.specs.psuWattage || part.specs.wattage}W`)
      if (part.specs.certification || part.specs.efficiency) specs.push(`效率: ${part.specs.certification || part.specs.efficiency}`)
      break
    case 'case':
      if (part.specs.caseFormFactor && Array.isArray(part.specs.caseFormFactor)) {
        specs.push(`支持: ${part.specs.caseFormFactor.join(', ')}`)
      } else if (Array.isArray(part.specs.formFactor)) {
        specs.push(`支持: ${part.specs.formFactor.join(', ')}`)
      }
      if (part.specs.maxGPULength || part.specs.maxGpuLength) {
        specs.push(`显卡长度: ${part.specs.maxGPULength || part.specs.maxGpuLength}mm`)
      }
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
  replaceOnly = false
}: PartSelectorDrawerProps) {
  const typeName = getPartTypeName(partType)

  const handleSelect = (part: Part) => {
    onSelect(part)
    onClose()
  }

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col">
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle className="text-xl">
            {replaceOnly ? `更换${typeName}` : `选择${typeName}`}
          </SheetTitle>
          <SheetDescription>
            {replaceOnly
              ? '选择新配件后将替换当前方案中的该项，不会加入购物车'
              : `共 ${availableParts.length} 个可选配件`}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {availableParts.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">暂无可用配件</p>
              </div>
            ) : (
              availableParts.map((part) => {
                const isSelected = selectedPartId === part.id
                const keySpecs = getKeySpecs(part)

                return (
                  <Card
                    key={part.id}
                    className={`overflow-hidden transition-all cursor-pointer hover:shadow-md ${
                      isSelected
                        ? 'ring-2 ring-primary border-primary'
                        : 'hover:border-primary/50'
                    }`}
                    onClick={() => handleSelect(part)}
                  >
                    <CardContent className="p-0">
                      <div className="flex">
                        {/* 配件图片 */}
                        <div className="relative w-32 h-32 bg-muted flex-shrink-0">
                          {part.image ? (
                            <div
                              className="w-full h-full bg-cover bg-center"
                              style={{ backgroundImage: `url(${part.image})` }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="h-10 w-10 text-muted-foreground" />
                            </div>
                          )}
                          {isSelected && (
                            <div className="absolute top-2 left-2 bg-primary text-primary-foreground p-1 rounded-full">
                              <Check className="h-3 w-3" />
                            </div>
                          )}
                        </div>

                        {/* 配件信息 */}
                        <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h3 className="font-semibold text-sm leading-tight line-clamp-2">
                                {part.name}
                              </h3>
                            </div>
                            <p className="text-xs text-muted-foreground mb-2">{part.brand}</p>

                            {/* 关键规格 */}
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

                          {/* 价格和按钮 */}
                          <div className="flex items-center justify-between mt-2 pt-2 border-t">
                            <span className="text-lg font-bold text-primary">
                              {formatPriceUSD(part.price)}
                            </span>
                            <Button
                              size="sm"
                              variant={isSelected ? "secondary" : "default"}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelect(part)
                              }}
                            >
                              {isSelected ? '已选择' : replaceOnly ? '更换为此' : '选择使用'}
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
