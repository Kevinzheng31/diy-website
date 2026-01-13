'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { getBuildById } from '@/data/recommendedBuilds'
import { cartIdToBuildId, isBuildCartId, isCustomBuildCartId } from '@/utils/buildCartMapping'
import { getCustomBuild } from '@/utils/customBuildStorage'
import CartItem from '@/components/CartItem'
import BuildCartItem from '@/components/BuildCartItem'
import CustomBuildCartItem from '@/components/CustomBuildCartItem'
import Link from 'next/link'
import { formatPriceUSD } from '@/utils/price'
import { calculateTotalQuantity, calculateItemTypes } from '@/utils/cartNormalize'

export default function CartPage() {
  const router = useRouter()
  const { items, isHydrated, getItemCount } = useCart()
  const requireAuth = useRequireAuth()

  // 处理去结算
  const handleCheckout = () => {
    if (items.length === 0) {
      alert('购物车为空，先去选购商品吧')
      router.push('/products')
      return
    }
    
    requireAuth(() => {
      router.push('/checkout')
    })
  }

  // 如果还未加载完成，显示加载状态
  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  // 使用CartItem的display快照展示商品信息（统一SKU抽象）
  // 重要：不再查询products表，所有展示信息都在CartItem.display快照中
  const cartItemsWithDisplay = items
    .map((cartItem) => {
      // 检查是否是推荐整机配置
      if (cartItem.sku_type === 'build' && isBuildCartId(cartItem.sku_id)) {
        const buildId = cartIdToBuildId(cartItem.sku_id)
        if (buildId) {
          const build = getBuildById(buildId)
          return build ? { 
            type: 'build' as const, 
            build, 
            quantity: cartItem.quantity, 
            price_each: cartItem.price_each,
            display: cartItem.display,
            originalCartItemId: cartItem.sku_id
          } : null
        }
        return null
      }
      // 检查是否是自定义装机配置
      if (cartItem.sku_type === 'custom_build' && isCustomBuildCartId(cartItem.sku_id)) {
        if (typeof cartItem.sku_id === 'number') {
          const customBuild = getCustomBuild(cartItem.sku_id)
          return customBuild ? { 
            type: 'customBuild' as const, 
            customBuild, 
            quantity: cartItem.quantity, 
            price_each: cartItem.price_each,
            display: cartItem.display,
            originalCartItemId: cartItem.sku_id
          } : null
        }
        return null
      }
      // 普通商品或超级特惠商品 - 直接使用display快照
      return { 
        type: 'product' as const, 
        sku_type: cartItem.sku_type,
        sku_id: cartItem.sku_id,
        quantity: cartItem.quantity,
        price_each: cartItem.price_each,
        original_price: cartItem.original_price,
        display: cartItem.display,
        originalCartItemId: cartItem.sku_id
      }
    })
    .filter((item): item is (
      | { type: 'product'; sku_type: string; sku_id: string | number; quantity: number; price_each: number; original_price?: number; display: any; originalCartItemId: string | number }
      | { type: 'build'; build: NonNullable<ReturnType<typeof getBuildById>>; quantity: number; price_each: number; display: any; originalCartItemId: string | number }
      | { type: 'customBuild'; customBuild: NonNullable<ReturnType<typeof getCustomBuild>>; quantity: number; price_each: number; display: any; originalCartItemId: string | number }
    ) => {
      // 验证价格快照（必须 > 0 且为有效数字）
      if (!item || !item.price_each || item.price_each <= 0 || !Number.isFinite(item.price_each)) {
        console.error('[Cart] Invalid price_each in cart item, filtering out:', item)
        return false
      }
      // 验证数量（必须 >= 1）
      if (!item.quantity || item.quantity < 1 || !Number.isInteger(item.quantity)) {
        console.error('[Cart] Invalid quantity in cart item, filtering out:', item)
        return false
      }
      // 验证display.name（必须非空）
      if (!item.display || !item.display.name || typeof item.display.name !== 'string' || item.display.name.trim() === '') {
        console.error('[Cart] Missing or empty display.name in cart item, filtering out:', item)
        return false
      }
      return item !== null
    })

  // 计算总价（使用price_each快照，不再依赖查询的产品数据）
  const totalPrice = cartItemsWithDisplay.reduce((total, item) => {
    // 所有类型都使用price_each快照
    return total + item.price_each * item.quantity
  }, 0)

  // 使用规范化后的数据统一计算摘要
  // 商品数量 = 所有商品的 quantity 之和
  const itemCount = calculateTotalQuantity(items)
  // 商品种类 = 不同 id 的数量
  const itemTypes = calculateItemTypes(items)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">购物车</h1>

        {items.length === 0 ? (
          // 空状态
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <svg
              className="w-24 h-24 mx-auto mb-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <p className="text-gray-600 text-lg mb-4">购物车为空</p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              返回首页
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：商品列表 */}
            <div className="lg:col-span-2 space-y-4">
              {cartItemsWithDisplay.map((item) => {
                if (item.type === 'product') {
                  return (
                    <CartItem 
                      key={`${item.sku_type}-${item.originalCartItemId}`} 
                      display={item.display}
                      quantity={item.quantity}
                      price_each={item.price_each}
                      original_price={item.original_price}
                      sku_type={item.sku_type}
                      sku_id={item.sku_id}
                    />
                  )
                } else if (item.type === 'build') {
                  return <BuildCartItem key={`build-${item.build.id}`} build={item.build} quantity={item.quantity} />
                } else {
                  return <CustomBuildCartItem key={`customBuild-${item.customBuild.id}`} customBuild={item.customBuild} quantity={item.quantity} />
                }
              })}
            </div>

            {/* 右侧：总价信息 */}
            <div className="lg:col-span-1">
              <div className="bg-white border border-gray-200 rounded-lg p-6 sticky top-4">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">订单摘要</h2>
                
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-gray-600">
                    <span>商品数量</span>
                    <span className="font-semibold">{itemCount} 件</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>商品种类</span>
                    <span className="font-semibold">{itemTypes} 种</span>
                  </div>
                  <div className="border-t border-gray-200 pt-3">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-gray-900">总计</span>
                      <span className="text-2xl font-bold text-red-600">
                        {formatPriceUSD(totalPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={items.length === 0}
                  className={`block w-full px-6 py-3 rounded-lg font-semibold transition-colors text-center ${
                    items.length === 0
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  去结算
                </button>

                <Link
                  href="/"
                  className="block mt-4 text-center text-blue-600 hover:text-blue-700 transition-colors"
                >
                  继续购物
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

