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

  const [buildMode, setBuildMode] = useState<BuildMode>('edit')
  const [buildConfig, setBuildConfig] = useState<BuildConfig>(createEmptyBuildConfig())
  const [compatibilityResults, setCompatibilityResults] = useState<CompatibilityResult[]>([])
  const [totalPrice, setTotalPrice] = useState(0)

  const [drawerState, setDrawerState] = useState<{
    open: boolean
    type: PartType | null
  }>({
    open: false,
    type: null,
  })

  const [replaceConfirm, setReplaceConfirm] = useState<{
    open: boolean
    partType: PartType | null
    oldPart: Part | null
    newPart: Part | null
  }>({ open: false, partType: null, oldPart: null, newPart: null })

  useEffect(() => {
    const draft = getBuildDraft()
    if (draft) {
      const restoredConfig = buildDraftToConfig(draft)
      setBuildConfig(restoredConfig)
      setTotalPrice(draft.totalPrice)
    }
  }, [])

  useEffect(() => {
    const price = calculateTotalPrice(buildConfig)
    setTotalPrice(price)

    const results = checkCompatibility(buildConfig)
    setCompatibilityResults(results)

    saveBuildDraft(buildConfig, price)
  }, [buildConfig])

  const handleSelectPart = (type: PartType, part: Part | null) => {
    setBuildConfig((prev) => ({
      ...prev,
      [type]: part,
    }))
  }

  const handleOpenDrawer = (type: PartType) => {
    setDrawerState({
      open: true,
      type,
    })
  }

  const handleCloseDrawer = () => {
    setDrawerState({
      open: false,
      type: null,
    })
  }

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

  const handleConfirmReplace = () => {
    if (!replaceConfirm.partType || !replaceConfirm.newPart) return
    setBuildConfig((prev) => ({
      ...prev,
      [replaceConfirm.partType!]: replaceConfirm.newPart!,
    }))
    setReplaceConfirm({ open: false, partType: null, oldPart: null, newPart: null })
    const el = document.getElementById(BUILD_SUMMARY_SECTION_ID)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleContinueAdjust = () => {
    setBuildMode('replace')
  }

  const handleSelectPlan = () => {
    requireAuth(() => {
      if (!isCartHydrated) return
      const finalResults = checkCompatibility(buildConfig)
      const hasCritical = finalResults.some((r) => r.level === 'critical')
      if (hasCritical) {
        const criticalMessages = finalResults
          .filter((r) => r.level === 'critical')
          .map((r) => r.message)
          .join('\n')
        if (!confirm(`Compatibility issues detected:\n\n${criticalMessages}\n\nDo you still want to add this build to cart?`)) {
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
        buildConfig.case,
      ].filter((part): part is Part => part !== null)

      if (partsToAdd.length === 0) {
        alert('Please select at least one part')
        return
      }

      const customBuildId = generateCustomBuildCartId()
      saveCustomBuild({
        id: customBuildId,
        name: 'Custom Build',
        price: totalPrice,
        parts: buildConfig,
        createdAt: Date.now(),
      })
      const partNames = partsToAdd.map((p) => p.name).filter(Boolean)
      const display = {
        name: 'Custom Build',
        image_url: partsToAdd[0]?.image || buildConfig.cpu?.image || buildConfig.gpu?.image,
        specs: { parts: partNames.join(' + ') },
        source_label: 'Custom Configuration',
      }
      addToCart('custom_build', customBuildId, totalPrice, display)
      router.push('/cart')
    })
  }

  const handleSaveConfig = () => {
    alert('Save configuration is under development')
  }

  const handleAddToCart = () => {
    requireAuth(() => {
      if (!isCartHydrated) return

      const finalResults = checkCompatibility(buildConfig)
      const hasCritical = finalResults.some((r) => r.level === 'critical')
      if (hasCritical) {
        const criticalMessages = finalResults
          .filter((r) => r.level === 'critical')
          .map((r) => r.message)
          .join('\n')
        if (!confirm(`Compatibility issues detected:\n\n${criticalMessages}\n\nDo you still want to continue adding to cart?`)) {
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
        buildConfig.case,
      ].filter((part) => part !== null)

      if (partsToAdd.length === 0) {
        alert('Please select at least one part')
        return
      }

      const customBuildId = generateCustomBuildCartId()

      saveCustomBuild({
        id: customBuildId,
        name: 'Custom Build',
        price: totalPrice,
        parts: buildConfig,
        createdAt: Date.now(),
      })

      const partNames = partsToAdd.map((part) => part.name).filter(Boolean)
      const display = {
        name: 'Custom Build',
        image_url: partsToAdd[0]?.image || buildConfig.cpu?.image || buildConfig.gpu?.image,
        specs: {
          parts: partNames.join(' + '),
        },
        source_label: 'Custom Configuration',
      }

      addToCart('custom_build', customBuildId, totalPrice, display)

      alert('Added to cart')
    })
  }

  const handleBuyNow = () => {
    requireAuth(() => {
      const finalResults = checkCompatibility(buildConfig)
      const hasCritical = finalResults.some((r) => r.level === 'critical')
      if (hasCritical) {
        const criticalMessages = finalResults
          .filter((r) => r.level === 'critical')
          .map((r) => r.message)
          .join('\n')
        if (!confirm(`Compatibility issues detected:\n\n${criticalMessages}\n\nDo you still want to continue checkout?`)) {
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
        buildConfig.case,
      ].filter((part) => part !== null)

      if (partsToAdd.length === 0) {
        alert('Please select at least one part')
        return
      }

      saveOrderDraft(buildConfig, totalPrice)
      router.push('/checkout?mode=build')
    })
  }

  return (
    <div className="space-y-6 page-enter">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <BuildPartAccordion
            buildConfig={buildConfig}
            buildMode={buildMode}
            onSelectPart={handleSelectPart}
            onOpenDrawer={handleOpenDrawer}
          />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <BuildSummaryCard buildConfig={buildConfig} />
          <BuildPriceBreakdown buildConfig={buildConfig} />
          <BuildCompatibilityPanel compatibilityResults={compatibilityResults} />
        </div>
      </div>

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

      <Dialog
        open={replaceConfirm.open}
        onOpenChange={(open) => !open && setReplaceConfirm({ open: false, partType: null, oldPart: null, newPart: null })}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Replacement</DialogTitle>
            <DialogDescription>
              {replaceConfirm.partType && (
                <>
                  Replace &quot;{replaceConfirm.oldPart?.name ?? 'Not selected'}&quot; with &quot;{replaceConfirm.newPart?.name}&quot; for this slot?
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplaceConfirm({ open: false, partType: null, oldPart: null, newPart: null })}>
              Cancel
            </Button>
            <Button onClick={handleConfirmReplace}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
