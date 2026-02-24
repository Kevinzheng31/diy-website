'use client'

import Link from 'next/link'
import { useCart } from '@/store/cartStore'
import { formatPriceUSD } from '@/utils/price'
import { buildIdToCartId, cartIdToBuildId } from '@/utils/buildCartMapping'
import { ActionButton } from '@/components/ui/action-button'

// 装机方案购物车项的 display 快照类型
interface BuildDisplay {
  name: string
  image_url?: string | null
  specs?: {
    cpu?: string
    gpu?: string
    memory?: string
  }
  source_label?: string
}

interface BuildCartItemProps {
  cartId: string
  price: number
  quantity: number
  display?: BuildDisplay
}

export default function BuildCartItem({ cartId, price, quantity, display }: BuildCartItemProps) {
  const { updateQuantity, removeFromCart } = useCart()
  const buildId = cartIdToBuildId(cartId)

  // 处理数量增加
  const handleIncrease = () => {
    updateQuantity(cartId, quantity + 1)
  }

  // 处理数量减少
  const handleDecrease = () => {
    if (quantity > 1) {
      updateQuantity(cartId, quantity - 1)
    } else {
      removeFromCart(cartId)
    }
  }

  // 处理删除
  const handleRemove = () => {
    removeFromCart(cartId)
  }

  // 计算小计
  const subtotal = price * quantity

  // 使用 display 快照中的信息
  const name = display?.name || '装机方案'
  const imageUrl = display?.image_url
  const specs = display?.specs || {}
  const sourceLabel = display?.source_label || '推荐配置'

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex flex-col md:flex-row gap-4">
        {/* 左侧：配置图片 */}
        <Link href={`/builds/${buildId}`} className="flex-shrink-0">
          <div className="w-full md:w-32 h-32 bg-gray-100 rounded-lg overflow-hidden">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={name}
                className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-400 to-purple-500">
                <svg className="w-12 h-12 text-white opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
              </div>
            )}
          </div>
        </Link>

        {/* 右侧：配置信息和操作 */}
        <div className="flex-1 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* 配置信息 */}
          <div className="flex-1">
            <Link href={`/builds/${buildId}`}>
              <h3 className="text-lg font-semibold text-gray-900 mb-1 hover:text-blue-600 transition-colors">
                {name}
              </h3>
            </Link>
            
            {/* 配置摘要 */}
            {(specs.cpu || specs.gpu || specs.memory) && (
              <p className="text-sm text-gray-600 mb-2">
                {[specs.cpu, specs.gpu, specs.memory].filter(Boolean).join(' / ')}
              </p>
            )}
            
            <div className="flex items-center space-x-4">
              <span className="text-xl font-bold text-red-600">
                {formatPriceUSD(price)}
              </span>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                {sourceLabel}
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
                className="px-3 py-2 min-w-0 h-auto"
                aria-label="减少数量"
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </ActionButton>
              <span className="px-4 py-2 min-w-[60px] text-center font-semibold text-gray-900">
                {quantity}
              </span>
              <ActionButton
                onClick={handleIncrease}
                variant="secondary"
                className="px-3 py-2 min-w-0 h-auto"
                aria-label="增加数量"
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </ActionButton>
            </div>

            {/* 小计 */}
            <div className="text-right min-w-[100px]">
              <p className="text-sm text-gray-600 mb-1">小计</p>
              <p className="text-xl font-bold text-red-600">
                {formatPriceUSD(subtotal)}
              </p>
            </div>

            {/* 删除按钮 */}
            <button
              onClick={handleRemove}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors"
              aria-label="删除配置"
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
