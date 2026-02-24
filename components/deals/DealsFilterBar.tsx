'use client'

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

export type DealType = 'all' | 'used' | 'like_new' | 'new_deal' | 'clearance'

interface DealsFilterBarProps {
  activeTab: DealType
  onTabChange: (tab: DealType) => void
  discountFilter: string
  onDiscountChange: (value: string) => void
  priceFilter: string
  onPriceChange: (value: string) => void
  inStockOnly: boolean
  onInStockChange: (checked: boolean) => void
  counts: {
    all: number
    used: number
    like_new: number
    new_deal: number
    clearance: number
  }
}

export default function DealsFilterBar({
  activeTab,
  onTabChange,
  discountFilter,
  onDiscountChange,
  priceFilter,
  onPriceChange,
  inStockOnly,
  onInStockChange,
  counts,
}: DealsFilterBarProps) {
  const tabs = [
    { id: 'all' as const, label: '全部特惠', count: counts.all },
    { id: 'new_deal' as const, label: '限时折扣', count: counts.new_deal },
    { id: 'like_new' as const, label: '开箱 / 准新', count: counts.like_new },
    { id: 'used' as const, label: '二手优品', count: counts.used },
    { id: 'clearance' as const, label: '清仓专区', count: counts.clearance },
  ]

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 bg-card rounded-lg border">
      {/* 左侧：Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => onTabChange(v as DealType)}>
        <TabsList className="h-auto flex-wrap">
          {tabs.map((tab) => (
            <TabsTrigger 
              key={tab.id} 
              value={tab.id}
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {tab.label}
              <span className="ml-1.5 text-xs bg-muted/50 px-1.5 py-0.5 rounded">
                {tab.count}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* 右侧：筛选器 */}
      <div className="flex flex-wrap items-center gap-3">
        {/* 折扣幅度 */}
        <Select value={discountFilter} onValueChange={onDiscountChange}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="折扣幅度" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部折扣</SelectItem>
            <SelectItem value="30">≥ 30% off</SelectItem>
            <SelectItem value="50">≥ 50% off</SelectItem>
            <SelectItem value="70">≥ 70% off</SelectItem>
          </SelectContent>
        </Select>

        {/* 价格区间 */}
        <Select value={priceFilter} onValueChange={onPriceChange}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="价格区间" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部价格</SelectItem>
            <SelectItem value="0-100">$0 - $100</SelectItem>
            <SelectItem value="100-500">$100 - $500</SelectItem>
            <SelectItem value="500-1000">$500 - $1000</SelectItem>
            <SelectItem value="1000+">$1000+</SelectItem>
          </SelectContent>
        </Select>

        {/* 仅显示有库存 */}
        <div className="flex items-center gap-2">
          <Switch
            id="in-stock"
            checked={inStockOnly}
            onCheckedChange={onInStockChange}
          />
          <Label htmlFor="in-stock" className="text-sm cursor-pointer">
            仅有库存
          </Label>
        </div>
      </div>
    </div>
  )
}
