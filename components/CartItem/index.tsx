'use client'

import Link from 'next/link'
import { useCart } from '@/store/cartStore'
import type { NormalizedProduct } from '@/types/product'
import { formatPriceUSD } from '@/utils/price'

interface CartItemProps {
  product: NormalizedProduct
  quantity: number
}

export default function CartItem({ product, quantity }: CartItemProps) {
  const { updateQuantity, removeFromCart } = useCart()

  // 处理数量增加
  const handleIncrease = () => {
    updateQuantity(product.id, quantity + 1)
  }

  // 处理数量减少
  const handleDecrease = () => {
    if (quantity > 1) {
      updateQuantity(product.id, quantity - 1)
    } else {
      // 如果数量为 1，直接删除
      removeFromCart(product.id)
    }
  }

  // 处理删除
  const handleRemove = () => {
    removeFromCart(product.id)
  }

  // 计算小计
  const subtotal = product.currentPrice * quantity

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex flex-col md:flex-row gap-4">
        {/* 左侧：商品图片 */}
        <Link href={`/products/${product.id}`} className="flex-shrink-0">
          <div className="w-full md:w-32 h-32 bg-gray-100 rounded-lg overflow-hidden">
            <div
              className="w-full h-full bg-cover bg-center hover:scale-110 transition-transform duration-300"
              style={{ backgroundImage: `url(${product.image})` }}
            />
          </div>
        </Link>

        {/* 右侧：商品信息和操作 */}
        <div className="flex-1 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* 商品信息 */}
          <div className="flex-1">
            <Link href={`/products/${product.id}`}>
              <h3 className="text-lg font-semibold text-gray-900 mb-1 hover:text-blue-600 transition-colors">
                {product.name}
              </h3>
            </Link>
            <p className="text-sm text-gray-600 mb-2">
              {product.brand} / {product.category}
            </p>
            <div className="flex items-center space-x-4">
              <span className="text-xl font-bold text-red-600">
                {formatPriceUSD(product.currentPrice)}
              </span>
              {product.originalPrice > product.currentPrice && (
                <span className="text-sm text-gray-500 line-through">
                  {formatPriceUSD(product.originalPrice)}
                </span>
              )}
            </div>
          </div>

          {/* 数量操作和删除 */}
          <div className="flex items-center gap-4">
            {/* 数量选择器 */}
            <div className="flex items-center border border-gray-300 rounded-lg">
              <button
                onClick={handleDecrease}
                className="px-3 py-2 text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="减少数量"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </button>
              <span className="px-4 py-2 min-w-[60px] text-center font-semibold text-gray-900">
                {quantity}
              </span>
              <button
                onClick={handleIncrease}
                className="px-3 py-2 text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="增加数量"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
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
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

