'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { BuildConfig, createEmptyBuildConfig, calculateTotalPrice, getPartTypeName } from '@/types/buildConfig'
import { PartType, getPartsByType, Part } from '@/data/parts'
import { checkCompatibility, type CompatibilityResult } from '@/core/compatibility'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatPriceUSD } from '@/utils/price'
import { generateCustomBuildCartId } from '@/utils/buildCartMapping'
import { saveCustomBuild } from '@/utils/customBuildStorage'
import { saveBuildDraft, getBuildDraft, buildDraftToConfig } from '@/utils/buildDraftStorage'
import { saveOrderDraft } from '@/utils/orderDraftStorage'
import PartSelector from '@/components/PartSelector'
import PartSelectorDrawer from '@/components/build/PartSelectorDrawer'

// 所有配件类型
const partTypes: PartType[] = ['cpu', 'gpu', 'motherboard', 'memory', 'storage', 'psu', 'case']

export default function CustomBuildPage() {
  const router = useRouter()
  const { addToCart, isHydrated: isCartHydrated } = useCart()
  const requireAuth = useRequireAuth()

  // 配置状态
  const [buildConfig, setBuildConfig] = useState<BuildConfig>(createEmptyBuildConfig())
  
  // 展开状态（每个配件模块）
  const [expandedParts, setExpandedParts] = useState<Record<PartType, boolean>>({
    cpu: true,
    gpu: false,
    motherboard: false,
    memory: false,
    storage: false,
    psu: false,
    case: false
  })

  // 兼容性检查结果
  const [compatibilityResults, setCompatibilityResults] = useState<CompatibilityResult[]>([])

  // 总价
  const [totalPrice, setTotalPrice] = useState(0)

  // 初始化：从 buildDraft 恢复配置
  useEffect(() => {
    const draft = getBuildDraft()
    if (draft) {
      const restoredConfig = buildDraftToConfig(draft)
      setBuildConfig(restoredConfig)
      setTotalPrice(draft.totalPrice)
    }
  }, [])

  // Drawer 状态
  const [drawerState, setDrawerState] = useState<{
    open: boolean
    type: PartType | null
  }>({
    open: false,
    type: null
  })

  // 当配置变化时，重新计算价格和兼容性，并保存到 buildDraft
  useEffect(() => {
    const price = calculateTotalPrice(buildConfig)
    setTotalPrice(price)

    // 使用新的兼容性检查引擎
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

  // 从 Drawer 选择配件
  const handleDrawerSelect = (part: Part) => {
    if (drawerState.type) {
      handleSelectPart(drawerState.type, part)
    }
  }

  // 切换展开状态
  const handleToggleExpand = (type: PartType) => {
    setExpandedParts(prev => ({
      ...prev,
      [type]: !prev[type]
    }))
  }

  // 加入购物车
  const handleAddToCart = () => {
    requireAuth(() => {
      if (!isCartHydrated) return

      // 结算前再次检查兼容性（不阻止，仅提示）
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

      // 检查是否选择了必要配件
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

      // 构建display快照
      const partNames = partsToAdd.map(part => part.name).filter(Boolean)
      const display = {
        name: '自定义装机',
        image_url: partsToAdd[0]?.image || buildConfig.cpu?.image || buildConfig.gpu?.image,
        specs: {
          parts: partNames.join(' + ')
        },
        source_label: '自定义配置'
      }

      // 将整个配置作为一个 item 加入购物车（统一SKU抽象）
      addToCart('custom_build', customBuildId, totalPrice, display)

      alert('已加入购物车')
    })
  }

  // 立即购买
  const handleBuyNow = () => {
    requireAuth(() => {
      // 结算前再次检查兼容性（不阻止，仅提示）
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

      // 检查是否选择了必要配件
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

      // 跳转到结算页（带 mode=build 参数）
      router.push('/checkout?mode=build')
    })
  }

  // 保存配置（占位）
  const handleSaveConfig = () => {
    alert('保存配置功能开发中...')
  }

  // 检查是否有选中的配件
  const hasSelectedParts = Object.values(buildConfig).some(part => part !== null)

  return (
    <div className="space-y-6">
      {/* 操作按钮栏 */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex-1">
            <div className="text-2xl font-bold text-gray-900 mb-1">
              {formatPriceUSD(totalPrice)}
            </div>
            <p className="text-sm text-gray-600">预估总价</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleSaveConfig}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-semibold"
            >
              保存配置
            </button>
            <button
              onClick={handleAddToCart}
              disabled={!hasSelectedParts}
              className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                hasSelectedParts
                  ? 'bg-orange-500 text-white hover:bg-orange-600'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              加入购物车
            </button>
            <button
              onClick={handleBuyNow}
              disabled={!hasSelectedParts}
              className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                hasSelectedParts
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              立即购买
            </button>
          </div>
        </div>
      </div>

      {/* 配件选择模块 */}
      <div className="space-y-4">
        {partTypes.map(type => (
          <PartSelector
            key={type}
            type={type}
            selectedPart={buildConfig[type]}
            availableParts={getPartsByType(type)}
            onSelect={(part) => handleSelectPart(type, part)}
            isExpanded={expandedParts[type]}
            onToggleExpand={() => handleToggleExpand(type)}
            onOpenDrawer={handleOpenDrawer}
          />
        ))}
      </div>

      {/* 配件选择 Drawer */}
      {drawerState.type && (
        <PartSelectorDrawer
          open={drawerState.open}
          onClose={handleCloseDrawer}
          partType={drawerState.type}
          selectedPartId={buildConfig[drawerState.type]?.id || null}
          availableParts={getPartsByType(drawerState.type)}
          onSelect={handleDrawerSelect}
        />
      )}

      {/* 兼容性检查结果 - 永远显示 */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">兼容性检查</h3>
        {compatibilityResults.length === 0 ? (
          // 没有问题时显示绿色成功提示
          <div className="p-4 rounded-lg bg-green-50 border border-green-200">
            <div className="flex items-center">
              <div className="flex-shrink-0 w-5 h-5 rounded-full bg-green-500 flex items-center justify-center mr-3">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <p className="text-sm text-green-800 font-medium">
                系统未检测到兼容性问题
              </p>
            </div>
          </div>
        ) : (
          // 有问题时显示所有问题
          <div className="space-y-2">
            {compatibilityResults.map((result, index) => {
              // 根据级别设置样式
              const levelStyles = {
                critical: {
                  bg: 'bg-red-50',
                  border: 'border-red-200',
                  iconBg: 'bg-red-500',
                  text: 'text-red-800',
                  icon: (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  )
                },
                warning: {
                  bg: 'bg-yellow-50',
                  border: 'border-yellow-200',
                  iconBg: 'bg-yellow-500',
                  text: 'text-yellow-800',
                  icon: (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  )
                },
                info: {
                  bg: 'bg-blue-50',
                  border: 'border-blue-200',
                  iconBg: 'bg-blue-500',
                  text: 'text-blue-800',
                  icon: (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  )
                }
              }

              const styles = levelStyles[result.level]

              return (
                <div
                  key={index}
                  className={`p-3 rounded-lg ${styles.bg} ${styles.border} border`}
                >
                  <div className="flex items-start">
                    <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center mr-3 ${styles.iconBg}`}>
                      {styles.icon}
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm ${styles.text}`}>
                        {result.message}
                      </p>
                      {result.relatedParts && result.relatedParts.length > 0 && (
                        <p className="text-xs text-gray-500 mt-1">
                          相关配件：{result.relatedParts.join('、')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 配置摘要（当有选中配件时显示） */}
      {hasSelectedParts && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">配置摘要</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partTypes.map(type => {
              const part = buildConfig[type]
              if (!part) return null
              return (
                <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">{getPartTypeName(type)}</p>
                    <p className="font-semibold text-gray-900">{part.name}</p>
                  </div>
                  <span className="text-lg font-bold text-red-600">
                    {formatPriceUSD(part.price)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
