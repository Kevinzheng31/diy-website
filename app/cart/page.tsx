'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/store/cartStore'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { isBuildCartId, isCustomBuildCartId } from '@/utils/buildCartMapping'
import { getCustomBuild } from '@/utils/customBuildStorage'
import { cartQualifiesForAssemblyService } from '@/lib/cartAssemblyService'
import { isAssemblyServiceEnabled, getAssemblyServicePrice } from '@/config/assemblyService'
import CartItem from '@/components/CartItem'
import BuildCartItem from '@/components/BuildCartItem'
import CustomBuildCartItem from '@/components/CustomBuildCartItem'
import Link from 'next/link'
import { formatPriceUSD } from '@/utils/price'
import { ActionButton } from '@/components/ui/action-button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Info } from 'lucide-react'

const ASSEMBLY_STORAGE_KEY = 'cart-need-assembly'

export default function CartPage() {
  const router = useRouter()
  const { items, isHydrated, getSelectedTotal, getSelectedCount, getSelectedItems } = useCart()
  const requireAuth = useRequireAuth()

  const showAssemblyOption = isHydrated && isAssemblyServiceEnabled() && cartQualifiesForAssemblyService(items)
  const assemblyPrice = getAssemblyServicePrice()

  const [needAssembly, setNeedAssembly] = useState(false)
  const [assemblyInfoOpen, setAssemblyInfoOpen] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ASSEMBLY_STORAGE_KEY)
      setNeedAssembly(raw === '1')
    } catch {
      setNeedAssembly(false)
    }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(ASSEMBLY_STORAGE_KEY, needAssembly ? '1' : '0')
    } catch {
      // ignore
    }
  }, [needAssembly])

  // 获取选中的商品
  const selectedItems = getSelectedItems()
  const selectedTotal = getSelectedTotal()
  const selectedCount = getSelectedCount()
  
  // 处理去结算
  const handleCheckout = () => {
    if (items.length === 0) {
      alert('购物车为空，先去选购商品吧')
      router.push('/products')
      return
    }
    
    if (selectedItems.length === 0) {
      alert('请选择要结算的商品')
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
  // 重要：不再查询任何假数据，所有展示信息都在CartItem.display快照中
  const cartItemsWithDisplay = items
    .map((cartItem) => {
      // 检查是否是推荐整机配置 - 完全使用 display 快照
      if (cartItem.sku_type === 'build' && isBuildCartId(cartItem.sku_id)) {
        return { 
          type: 'build' as const, 
          cartId: cartItem.sku_id as string,
          quantity: cartItem.quantity, 
          price_each: cartItem.price_each,
          display: cartItem.display,
          originalCartItemId: cartItem.sku_id,
          selected: cartItem.selected !== undefined ? cartItem.selected : true
        }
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
            originalCartItemId: cartItem.sku_id,
            selected: cartItem.selected !== undefined ? cartItem.selected : true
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
        originalCartItemId: cartItem.sku_id,
        selected: cartItem.selected !== undefined ? cartItem.selected : true
      }
    })
    .filter((item): item is (
      | { type: 'product'; sku_type: string; sku_id: string | number; quantity: number; price_each: number; original_price?: number; display: any; originalCartItemId: string | number; selected: boolean }
      | { type: 'build'; cartId: string; quantity: number; price_each: number; display: any; originalCartItemId: string | number; selected: boolean }
      | { type: 'customBuild'; customBuild: NonNullable<ReturnType<typeof getCustomBuild>>; quantity: number; price_each: number; display: any; originalCartItemId: string | number; selected: boolean }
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

  // 计算选中商品的总价（使用store中的方法，确保一致性）
  // 注意：selectedTotal 已在组件顶部从 store 获取

  // 计算选中商品的种类数
  const selectedItemTypes = selectedItems.length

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
                      selected={item.selected}
                    />
                  )
                } else if (item.type === 'build') {
                  return (
                    <BuildCartItem 
                      key={`build-${item.cartId}`} 
                      cartId={item.cartId}
                      price={item.price_each}
                      quantity={item.quantity}
                      display={item.display}
                    />
                  )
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
                    <span>已选商品</span>
                    <span className="font-semibold">{selectedCount} 件</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>已选种类</span>
                    <span className="font-semibold">{selectedItemTypes} 种</span>
                  </div>

                  {/* 组装服务选项（管理员可关闭） */}
                  {showAssemblyOption && (
                    <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id="need-assembly"
                          checked={needAssembly}
                          onCheckedChange={(v) => setNeedAssembly(v === true)}
                        />
                        <label htmlFor="need-assembly" className="flex-1 cursor-pointer text-sm">
                          <span className="font-medium text-gray-900">我需要组装服务</span>
                          <span className="ml-1 text-red-600 font-semibold">
                            {formatPriceUSD(assemblyPrice)}
                          </span>
                        </label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                          onClick={() => setAssemblyInfoOpen(true)}
                          aria-label="查看组装服务说明"
                        >
                          <Info className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="border-t border-gray-200 pt-3">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-gray-900">总计</span>
                      <span className="text-2xl font-bold text-red-600">
                        {formatPriceUSD(selectedTotal + (needAssembly ? assemblyPrice : 0))}
                      </span>
                    </div>
                    {selectedItems.length === 0 && items.length > 0 && (
                      <p className="text-sm text-orange-600 mt-2">请勾选要结算的商品</p>
                    )}
                  </div>
                </div>

                <ActionButton
                  onClick={handleCheckout}
                  disabled={selectedItems.length === 0}
                  className="w-full px-6 py-3"
                  variant={selectedItems.length === 0 ? 'secondary' : 'primary'}
                >
                  {selectedItems.length === 0 ? '请选择要结算的商品' : '去结算'}
                </ActionButton>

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

        {/* 组装服务说明弹窗 */}
        <Dialog open={assemblyInfoOpen} onOpenChange={setAssemblyInfoOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>组装服务说明</DialogTitle>
              <DialogDescription asChild>
                <div className="space-y-3 text-left">
                  <section>
                    <h4 className="font-semibold text-foreground mb-1">服务包含内容</h4>
                    <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
                      <li>整机配件安装（CPU、内存、硬盘、显卡、散热、电源等）</li>
                      <li>线材整理与走线</li>
                      <li>开机自检与系统基础设置建议</li>
                      <li>包装加固后发货</li>
                    </ul>
                  </section>
                  <section className="rounded-md bg-amber-50 border border-amber-200 p-3">
                    <p className="text-sm text-amber-800 font-medium">
                      选择组装服务将导致 <strong>3–7 个工作日</strong> 的发货延迟，请知悉。
                    </p>
                  </section>
                </div>
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end">
              <Button onClick={() => setAssemblyInfoOpen(false)}>知道了</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
