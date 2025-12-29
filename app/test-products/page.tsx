'use client'

// 测试页面：在前端调用 Supabase 读取 products 数据
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

export default function ProductsTestPage() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true)
        setError(null)

        // 从 Supabase 查询 products 表
        const { data, error: supabaseError } = await supabase
          .from('products')
          .select('*')
          .order('id', { ascending: true })
          .limit(10) // 限制返回 10 条记录

        if (supabaseError) {
          throw supabaseError
        }

        setProducts(data || [])
      } catch (err: any) {
        console.error('获取产品数据失败:', err)
        setError(err.message || '获取数据失败')
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          Supabase Products 测试页面
        </h1>

        {loading && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <p className="text-blue-800">正在加载数据...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-800 font-semibold">错误：</p>
            <p className="text-red-600">{error}</p>
            <p className="text-sm text-red-500 mt-2">
              提示：请确保 Supabase 中已创建 products 表，并且 RLS 策略允许匿名读取
            </p>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
              <p className="text-green-800 font-semibold">
                成功！找到 {products.length} 条产品记录
              </p>
            </div>

            {products.length === 0 ? (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-yellow-800">
                  products 表中暂无数据。请在 Supabase 控制台中创建表并插入测试数据。
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {product.name || `产品 #${product.id}`}
                    </h3>
                    <pre className="text-xs bg-gray-100 p-3 rounded overflow-auto">
                      {JSON.stringify(product, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div className="mt-8 bg-gray-100 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">测试说明：</h2>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
            <li>此页面直接从 Supabase 读取 products 表数据</li>
            <li>如果看到错误，请检查 Supabase 表是否存在</li>
            <li>确保 RLS 策略允许匿名用户读取数据</li>
            <li>也可以访问 <code className="bg-gray-200 px-1 rounded">/api/products</code> 查看 API 响应</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

