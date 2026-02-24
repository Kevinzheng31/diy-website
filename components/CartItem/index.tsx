'use client'

import Link from 'next/link'
import { useCart, ItemDisplaySnapshot } from '@/store/cartStore'
import { formatPriceUSD } from '@/utils/price'
import { Checkbox } from '@/components/ui/checkbox'
import { ActionButton } from '@/components/ui/action-button'

interface CartItemProps {
  display: ItemDisplaySnapshot  // 展示快照（必须提供）
  quantity: number
  price_each: number  // 单价快照（必须提供）
  original_price?: number  // 原价（可选）
  sku_type: 'product' | 'super_deal' | 'build' | 'custom_build'  // SKU类型
  sku_id: string | number  // SKU ID（用于操作）
  selected?: boolean  // 是否选中（默认 true）
}

export default function CartItem({ display, quantity, price_each, original_price, sku_type, sku_id, selected = true }: CartItemProps) {
  const { updateQuantity, removeFromCart, toggleSelected } = useCart()

  // 处理数量增加
  const handleIncrease = () => {
    updateQuantity(sku_id, quantity + 1)
  }

  // 处理数量减少
  const handleDecrease = () => {
    if (quantity > 1) {
      updateQuantity(sku_id, quantity - 1)
    } else {
      // 如果数量为 1，直接删除
      removeFromCart(sku_id)
    }
  }

  // 处理删除
  const handleRemove = () => {
    removeFromCart(sku_id)
  }

  // 计算小计（使用price_each快照）
  const subtotal = price_each * quantity
  
  // 构建商品链接（根据sku_type）
  const productLink = sku_type === 'super_deal' 
    ? `/deals/${sku_id}` 
    : sku_type === 'product' 
      ? `/products/${sku_id}` 
      : undefined

  // 处理选中状态切换
  const handleToggleSelected = () => {
    toggleSelected(sku_id)
  }

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all ${!selected ? 'opacity-60' : ''}`}>
      <div className="flex flex-col md:flex-row gap-4">
        {/* 左侧：Checkbox + 商品图片 */}
        <div className="flex items-start gap-3">
          {/* Checkbox */}
          <div className="flex items-center pt-1">
            <Checkbox
              checked={selected}
              onCheckedChange={handleToggleSelected}
              className="h-5 w-5"
            />
          </div>
          
          {/* 商品图片 */}
          {display.image_url ? (
          productLink ? (
            <Link href={productLink} className="flex-shrink-0">
              <div className="w-full md:w-32 h-32 bg-gray-100 rounded-lg overflow-hidden">
                <div
                  className="w-full h-full bg-cover bg-center hover:scale-110 transition-transform duration-300"
                  style={{ backgroundImage: `url(${display.image_url})` }}
                />
              </div>
            </Link>
          ) : (
            <div className="flex-shrink-0">
              <div className="w-full md:w-32 h-32 bg-gray-100 rounded-lg overflow-hidden">
                <div
                  className="w-full h-full bg-cover bg-center"
                  style={{ backgroundImage: `url(${display.image_url})` }}
                />
              </div>
            </div>
          )
        ) : (
          <div className="flex-shrink-0">
            <div className="w-full md:w-32 h-32 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
              <span className="text-gray-400 text-sm">无图片</span>
            </div>
          </div>
        )}
        </div>

        {/* 右侧：商品信息和操作 */}
        <div className="flex-1 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* 商品信息 */}
          <div className="flex-1">
            {productLink ? (
              <Link href={productLink}>
                <h3 className="text-lg font-semibold text-gray-900 mb-1 hover:text-blue-600 transition-colors">
                  {display.name}
                </h3>
              </Link>
            ) : (
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                {display.name}
              </h3>
            )}
            {display.source_label && (
              <p className="text-sm text-orange-600 mb-1 font-semibold">
                {display.source_label}
              </p>
            )}
            {display.specs && typeof display.specs === 'object' && Object.keys(display.specs).length > 0 && (
              <p className="text-sm text-gray-600 mb-2">
                {typeof display.specs.parts === 'string' 
                  ? display.specs.parts 
                  : Object.entries(display.specs).slice(0, 2).map(([key, value]) => `${key}: ${value}`).join(', ')}
              </p>
            )}
            <div className="flex items-center space-x-4">
              <span className="text-xl font-bold text-red-600">
                {formatPriceUSD(price_each)}
              </span>
              {original_price && original_price > price_each && (
                <span className="text-sm text-gray-500 line-through">
                  {formatPriceUSD(original_price)}
                </span>
              )}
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
              aria-label="删除商品"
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

