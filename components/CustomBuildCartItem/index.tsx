'use client'

import { useCart } from '@/store/cartStore'
import { removeCustomBuild } from '@/utils/customBuildStorage'
import { formatPriceUSD } from '@/utils/price'
import type { CustomBuildData } from '@/utils/customBuildStorage'
import { ActionButton } from '@/components/ui/action-button'

interface CustomBuildCartItemProps {
  customBuild: CustomBuildData
  quantity: number
}

export default function CustomBuildCartItem({ customBuild, quantity }: CustomBuildCartItemProps) {
  const { updateQuantity, removeFromCart } = useCart()

  // 处理数量增加
  const handleIncrease = () => {
    updateQuantity(customBuild.id, quantity + 1)
  }

  // 处理数量减少
  const handleDecrease = () => {
    if (quantity > 1) {
      updateQuantity(customBuild.id, quantity - 1)
    } else {
      // 如果数量为 1，直接删除
      handleRemove()
    }
  }

  // 处理删除
  const handleRemove = () => {
    removeFromCart(customBuild.id)
    removeCustomBuild(customBuild.id)
  }

  // 计算小计
  const subtotal = customBuild.price * quantity

  // 获取配件列表摘要
  const getPartsSummary = () => {
    const parts = []
    if (customBuild.parts.cpu) parts.push(`CPU: ${customBuild.parts.cpu.name}`)
    if (customBuild.parts.gpu) parts.push(`显卡: ${customBuild.parts.gpu.name}`)
    if (customBuild.parts.motherboard) parts.push(`主板: ${customBuild.parts.motherboard.name}`)
    if (customBuild.parts.memory) parts.push(`内存: ${customBuild.parts.memory.name}`)
    if (customBuild.parts.storage) parts.push(`存储: ${customBuild.parts.storage.name}`)
    if (customBuild.parts.psu) parts.push(`电源: ${customBuild.parts.psu.name}`)
    if (customBuild.parts.case) parts.push(`机箱: ${customBuild.parts.case.name}`)
    return parts.slice(0, 3).join(' · ') + (parts.length > 3 ? ' ...' : '')
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex flex-col md:flex-row gap-4">
        {/* 左侧：配置图片占位 */}
        <div className="flex-shrink-0">
          <div className="w-full md:w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg overflow-hidden flex items-center justify-center">
            <svg
              className="w-16 h-16 text-white opacity-80"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              width="64"
              height="64"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
          </div>
        </div>

        {/* 右侧：配置信息和操作 */}
        <div className="flex-1 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* 配置信息 */}
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {customBuild.name}
            </h3>
            <p className="text-sm text-gray-600 mb-2">
              {getPartsSummary()}
            </p>
            <div className="flex items-center space-x-4">
              <span className="text-xl font-bold text-red-600">
                {formatPriceUSD(customBuild.price)}
              </span>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                自定义配置
              </span>
            </div>
          </div>

          {/* 数量操作和删除 */}
          <div className="flex items-center gap-4">
            {/* 数量选择器 */}
            <div className="flex items-center border border-gray-300 rounded-lg">
              <ActionButton
                onClick={handleDecrease}
                variant="secondary"
                className="px-3 py-1 min-w-0 h-auto"
              >
                −
              </ActionButton>
              <span className="px-4 py-1 text-gray-900 font-semibold min-w-[3rem] text-center">
                {quantity}
              </span>
              <ActionButton
                onClick={handleIncrease}
                variant="secondary"
                className="px-3 py-1 min-w-0 h-auto"
              >
                +
              </ActionButton>
            </div>

            {/* 小计 */}
            <div className="text-right">
              <p className="text-sm text-gray-600">小计</p>
              <p className="text-lg font-bold text-red-600">
                {formatPriceUSD(subtotal)}
              </p>
            </div>

            {/* 删除按钮 */}
            <button
              onClick={handleRemove}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors"
              title="删除"
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

