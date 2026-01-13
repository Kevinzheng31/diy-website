'use client'

import { useCart } from '@/store/cartStore'

export default function TestCartPage() {
  const { items, addToCart, removeFromCart, updateQuantity, clearCart, getItemCount } = useCart()

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">购物车功能测试页面</h1>
      
      <div className="space-y-6">
        {/* 测试按钮区域 */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">测试操作</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => addToCart('product', 1, 99.99, { name: '测试商品 1', image_url: undefined, specs: undefined, source_label: undefined })}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              添加商品 1 ($99.99)
            </button>
            <button
              onClick={() => addToCart('product', 2, 199.99, { name: '测试商品 2', image_url: undefined, specs: undefined, source_label: undefined })}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              添加商品 2 ($199.99)
            </button>
            <button
              onClick={() => addToCart('super_deal', 'test-deal-3', 299.99, { name: '测试超级特惠商品 3', image_url: undefined, specs: undefined, source_label: '超级特惠' })}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              添加超级特惠 3 ($299.99)
            </button>
            <button
              onClick={clearCart}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              清空购物车
            </button>
          </div>
        </div>

        {/* 购物车状态显示 */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">购物车状态</h2>
          <div className="space-y-2">
            <p className="text-gray-700">
              <span className="font-semibold">商品总数：</span>
              {getItemCount()}
            </p>
            <p className="text-gray-700">
              <span className="font-semibold">商品种类数：</span>
              {items.length}
            </p>
          </div>
        </div>

        {/* 购物车项列表 */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">购物车项列表</h2>
          {items.length === 0 ? (
            <p className="text-gray-500">购物车为空</p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={`${item.sku_type}-${item.sku_id}`}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex-1">
                    <p className="font-semibold">SKU类型: {item.sku_type}, SKU ID: {String(item.sku_id)}</p>
                    <p className="text-gray-700 font-medium">{item.display.name || '未命名商品'}</p>
                    {item.display.source_label && (
                      <p className="text-xs text-orange-600">{item.display.source_label}</p>
                    )}
                    <p className="text-gray-600">数量: {item.quantity}</p>
                    <p className="text-gray-600">单价: ${item.price_each.toFixed(2)}</p>
                    <p className="text-gray-600 font-semibold">小计: ${(item.price_each * item.quantity).toFixed(2)}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => updateQuantity(item.sku_id, item.quantity - 1)}
                      className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                    >
                      -
                    </button>
                    <span className="w-12 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.sku_id, item.quantity + 1)}
                      className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                    >
                      +
                    </button>
                    <button
                      onClick={() => removeFromCart(item.sku_id)}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 ml-4"
                    >
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* localStorage 状态 */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">localStorage 状态</h2>
          <div className="space-y-2">
            <p className="text-gray-700">
              <span className="font-semibold">存储键名：</span>
              diy-website-cart
            </p>
            <p className="text-gray-700">
              <span className="font-semibold">存储内容：</span>
            </p>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(items, null, 2)}
            </pre>
            <button
              onClick={() => {
                const stored = localStorage.getItem('diy-website-cart')
                alert(stored || 'localStorage 中没有数据')
              }}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 mt-2"
            >
              查看 localStorage 原始数据
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

