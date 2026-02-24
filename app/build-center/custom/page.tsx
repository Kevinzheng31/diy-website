'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { BuildConfig, createEmptyBuildConfig, calculateTotalPrice, type BuildMode } from '@/types/buildConfig'
import { PartType, getPartsByType, Part } from '@/data/parts'
import { checkCompatibility, type CompatibilityResult } from '@/core/compatibility'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { generateCustomBuildCartId } from '@/utils/buildCartMapping'
import { saveCustomBuild } from '@/utils/customBuildStorage'
import { saveBuildDraft, getBuildDraft, buildDraftToConfig } from '@/utils/buildDraftStorage'
import { saveOrderDraft } from '@/utils/orderDraftStorage'
import { BUILD_SUMMARY_SECTION_ID } from '@/components/build/BuildConfigurator'

// 组件导入
import BuildConfigurator from '@/components/build/BuildConfigurator'
import BuildPartAccordion from '@/components/build/BuildPartAccordion'
import BuildSummaryCard from '@/components/build/BuildSummaryCard'
import BuildPriceBreakdown from '@/components/build/BuildPriceBreakdown'
import BuildCompatibilityPanel from '@/components/build/BuildCompatibilityPanel'
import PartSelectorDrawer from '@/components/build/PartSelectorDrawer'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

export default function CustomBuildPage() {
  const router = useRouter()
  const { addToCart, isHydrated: isCartHydrated } = useCart()
  const requireAuth = useRequireAuth()

  // 装机模式：edit=编辑选配，replace=替换模式（禁止 addToCart，仅更换）
  const [buildMode, setBuildMode] = useState<BuildMode>('edit')

  // 配置状态
  const [buildConfig, setBuildConfig] = useState<BuildConfig>(createEmptyBuildConfig())
  
  // 兼容性检查结果
  const [compatibilityResults, setCompatibilityResults] = useState<CompatibilityResult[]>([])

  // 总价
  const [totalPrice, setTotalPrice] = useState(0)

  // Drawer 状态
  const [drawerState, setDrawerState] = useState<{
    open: boolean
    type: PartType | null
  }>({
    open: false,
    type: null
  })

  // 替换确认弹窗（仅 Replace Mode 使用）
  const [replaceConfirm, setReplaceConfirm] = useState<{
    open: boolean
    partType: PartType | null
    oldPart: Part | null
    newPart: Part | null
  }>({ open: false, partType: null, oldPart: null, newPart: null })

  // 初始化：从 buildDraft 恢复配置
  useEffect(() => {
    const draft = getBuildDraft()
    if (draft) {
      const restoredConfig = buildDraftToConfig(draft)
      setBuildConfig(restoredConfig)
      setTotalPrice(draft.totalPrice)
    }
  }, [])

  // 当配置变化时，重新计算价格和兼容性，并保存到 buildDraft
  useEffect(() => {
    const price = calculateTotalPrice(buildConfig)
    setTotalPrice(price)

    // 使用兼容性检查引擎
    const results = checkCompatibility(buildConfig)
    setCompatibilityResults(results)

    // 实时保存到 buildDraft
    saveBuildDraft(buildConfig, price)
  }, [buildConfig])

  // 选择配件
  const handleSelectPart = (type: PartType, part: Part | null) => {
    setBuildConfig(prev => ({
      ...prev,
      [type]: part
    }))
  }

  // 打开 Drawer
  const handleOpenDrawer = (type: PartType) => {
    setDrawerState({
      open: true,
      type
    })
  }

  // 关闭 Drawer
  const handleCloseDrawer = () => {
    setDrawerState({
      open: false,
      type: null
    })
  }

  // 从 Drawer 选择配件（Replace Mode 下弹出确认弹窗，禁止 addToCart）
  const handleDrawerSelect = (part: Part) => {
    if (!drawerState.type) return
    const type = drawerState.type
    if (buildMode === 'replace') {
      const oldPart = buildConfig[type]
      setReplaceConfirm({ open: true, partType: type, oldPart, newPart: part })
      handleCloseDrawer()
    } else {
      handleSelectPart(type, part)
    }
  }

  // 确认替换配件（仅 Replace Mode）
  const handleConfirmReplace = () => {
    if (!replaceConfirm.partType || !replaceConfirm.newPart) return
    setBuildConfig(prev => ({
      ...prev,
      [replaceConfirm.partType!]: replaceConfirm.newPart!,
    }))
    setReplaceConfirm({ open: false, partType: null, oldPart: null, newPart: null })
    const el = document.getElementById(BUILD_SUMMARY_SECTION_ID)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // 继续调整：切换到 Replace Mode
  const handleContinueAdjust = () => {
    console.log('[DEBUG] PAGE continue')
    setBuildMode('replace')
  }

  // 选择方案：将当前 buildConfig 一次性加入购物车并跳转购物车（仅 Replace Mode 可点）
  const handleSelectPlan = () => {
    console.log('[DEBUG] PAGE select')
    requireAuth(() => {
      if (!isCartHydrated) return
      const finalResults = checkCompatibility(buildConfig)
      const hasCritical = finalResults.some(r => r.level === 'critical')
      if (hasCritical) {
        const criticalMessages = finalResults
          .filter(r => r.level === 'critical')
          .map(r => r.message)
          .join('\n')
        if (!confirm(`检测到严重兼容性问题：\n\n${criticalMessages}\n\n是否仍要加入购物车？`)) {
          return
        }
      }
      const partsToAdd = [
        buildConfig.cpu,
        buildConfig.gpu,
        buildConfig.motherboard,
        buildConfig.memory,
        buildConfig.storage,
        buildConfig.psu,
        buildConfig.case
      ].filter((part): part is Part => part !== null)
      if (partsToAdd.length === 0) {
        alert('请至少选择一个配件')
        return
      }
      const customBuildId = generateCustomBuildCartId()
      saveCustomBuild({
        id: customBuildId,
        name: '自定义装机',
        price: totalPrice,
        parts: buildConfig,
        createdAt: Date.now()
      })
      const partNames = partsToAdd.map(p => p.name).filter(Boolean)
      const display = {
        name: '自定义装机',
        image_url: partsToAdd[0]?.image || buildConfig.cpu?.image || buildConfig.gpu?.image,
        specs: { parts: partNames.join(' + ') },
        source_label: '自定义配置'
      }
      addToCart('custom_build', customBuildId, totalPrice, display)
      router.push('/cart')
    })
  }

  // 保存配置
  const handleSaveConfig = () => {
    // TODO: 实现保存配置到后端
    alert('保存配置功能开发中...')
  }

  // 加入购物车
  const handleAddToCart = () => {
    requireAuth(() => {
      if (!isCartHydrated) return

      // 结算前再次检查兼容性
      const finalResults = checkCompatibility(buildConfig)
      const hasCritical = finalResults.some(r => r.level === 'critical')
      if (hasCritical) {
        const criticalMessages = finalResults
          .filter(r => r.level === 'critical')
          .map(r => r.message)
          .join('\n')
        if (!confirm(`检测到严重兼容性问题：\n\n${criticalMessages}\n\n是否仍要继续加入购物车？`)) {
          return
        }
      }

      // 检查是否选择了配件
      const partsToAdd = [
        buildConfig.cpu,
        buildConfig.gpu,
        buildConfig.motherboard,
        buildConfig.memory,
        buildConfig.storage,
        buildConfig.psu,
        buildConfig.case
      ].filter(part => part !== null)

      if (partsToAdd.length === 0) {
        alert('请至少选择一个配件')
        return
      }

      // 生成自定义装机配置的购物车 ID
      const customBuildId = generateCustomBuildCartId()
      
      // 保存自定义装机配置到 localStorage
      saveCustomBuild({
        id: customBuildId,
        name: '自定义装机',
        price: totalPrice,
        parts: buildConfig,
        createdAt: Date.now()
      })

      // 构建 display 快照
      const partNames = partsToAdd.map(part => part.name).filter(Boolean)
      const display = {
        name: '自定义装机',
        image_url: partsToAdd[0]?.image || buildConfig.cpu?.image || buildConfig.gpu?.image,
        specs: {
          parts: partNames.join(' + ')
        },
        source_label: '自定义配置'
      }

      // 将整个配置作为一个 item 加入购物车
      addToCart('custom_build', customBuildId, totalPrice, display)

      alert('已加入购物车')
    })
  }

  // 立即购买
  const handleBuyNow = () => {
    requireAuth(() => {
      // 结算前再次检查兼容性
      const finalResults = checkCompatibility(buildConfig)
      const hasCritical = finalResults.some(r => r.level === 'critical')
      if (hasCritical) {
        const criticalMessages = finalResults
          .filter(r => r.level === 'critical')
          .map(r => r.message)
          .join('\n')
        if (!confirm(`检测到严重兼容性问题：\n\n${criticalMessages}\n\n是否仍要继续购买？`)) {
          return
        }
      }

      // 检查是否选择了配件
      const partsToAdd = [
        buildConfig.cpu,
        buildConfig.gpu,
        buildConfig.motherboard,
        buildConfig.memory,
        buildConfig.storage,
        buildConfig.psu,
        buildConfig.case
      ].filter(part => part !== null)

      if (partsToAdd.length === 0) {
        alert('请至少选择一个配件')
        return
      }

      // 创建临时订单（orderDraft），不加入购物车
      saveOrderDraft(buildConfig, totalPrice)

      // 跳转到结算页
      router.push('/checkout?mode=build')
    })
  }

  return (
    <div className="space-y-6">
      {/* 顶部 Sticky 配置总览区 */}
      <BuildConfigurator
        buildConfig={buildConfig}
        compatibilityResults={compatibilityResults}
        buildMode={buildMode}
        onSaveConfig={handleSaveConfig}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        onContinueAdjust={handleContinueAdjust}
        onSelectPlan={handleSelectPlan}
      />

      {/* 主体区域：左右双栏布局 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 左侧：配件选择区（65%） */}
        <div className="lg:col-span-8 space-y-4">
          <BuildPartAccordion
            buildConfig={buildConfig}
            buildMode={buildMode}
            onSelectPart={handleSelectPart}
            onOpenDrawer={handleOpenDrawer}
          />
        </div>

        {/* 右侧：实时反馈区（35%） */}
        <div className="lg:col-span-4 space-y-4">
          {/* 配置摘要 */}
          <BuildSummaryCard buildConfig={buildConfig} />

          {/* 价格分布 */}
          <BuildPriceBreakdown buildConfig={buildConfig} />

          {/* 兼容性检查 */}
          <BuildCompatibilityPanel compatibilityResults={compatibilityResults} />
        </div>
      </div>

      {/* 配件选择 Drawer（Replace Mode 下 replaceOnly，不允许 addToCart） */}
      {drawerState.type && (
        <PartSelectorDrawer
          open={drawerState.open}
          onClose={handleCloseDrawer}
          partType={drawerState.type}
          selectedPartId={buildConfig[drawerState.type]?.id || null}
          availableParts={getPartsByType(drawerState.type)}
          onSelect={handleDrawerSelect}
          replaceOnly={buildMode === 'replace'}
        />
      )}

      {/* 替换确认弹窗（仅 Replace Mode） */}
      <Dialog open={replaceConfirm.open} onOpenChange={(open) => !open && setReplaceConfirm({ open: false, partType: null, oldPart: null, newPart: null })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>确认更换配件</DialogTitle>
            <DialogDescription>
              {replaceConfirm.partType && (
                <>
                  确定要将【{replaceConfirm.oldPart?.name ?? '未选'}】更换为【{replaceConfirm.newPart?.name}】吗？仅替换方案中该项，不影响其他配件。
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplaceConfirm({ open: false, partType: null, oldPart: null, newPart: null })}>
              取消
            </Button>
            <Button onClick={handleConfirmReplace}>
              确定更换
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
