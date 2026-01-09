// 装机推荐详情页
// 路由：/recommend-builds/[id]
// 
// 未来扩展说明：
// 后续将在此页面绑定多个具体商品（CPU、显卡、主板等），
// 展示真实配件列表、价格计算、一键加入购物车等功能。
'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

// 推荐装机数据类型（从 API 返回）
interface RecommendBuild {
  id: string
  title: string
  description: string | null
  cover_image: string | null
  order_index: number
  spec: Record<string, string> | null
}

// 配置清单字段映射（用于显示）
const SPEC_LABELS: Record<string, string> = {
  cpu: 'CPU',
  gpu: '显卡',
  motherboard: '主板',
  memory: '内存',
  storage: '存储',
  psu: '电源',
  cooler: 'CPU 散热',
  case: '机箱',
  case_fans: '机箱风扇',
}

export default function RecommendBuildDetailPage() {
  const params = useParams()
  const router = useRouter()
  const buildId = params.id as string
  const [build, setBuild] = useState<RecommendBuild | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 从 API 加载推荐详情
  useEffect(() => {
    async function loadBuild() {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/home/recommend-builds/${buildId}`, {
          cache: 'no-store'
        })
        const result = await response.json()

        if (response.ok && result.data) {
          // 调试日志：检查 API 返回的完整数据
          console.log('[BUILD SPEC] API response - Full data:', {
            fullData: result.data,
            spec: result.data.spec,
            specType: typeof result.data.spec,
            specIsNull: result.data.spec === null,
            specIsUndefined: result.data.spec === undefined,
            specIsString: typeof result.data.spec === 'string',
            specIsObject: typeof result.data.spec === 'object' && !Array.isArray(result.data.spec),
            specKeys: result.data.spec && typeof result.data.spec === 'object' ? Object.keys(result.data.spec) : [],
            specKeysLength: result.data.spec && typeof result.data.spec === 'object' ? Object.keys(result.data.spec).length : 0,
            specValues: result.data.spec && typeof result.data.spec === 'object' ? Object.values(result.data.spec) : [],
            specStringified: result.data.spec ? JSON.stringify(result.data.spec) : 'null'
          })
          
          // 如果 spec 是字符串，尝试解析
          let processedSpec = result.data.spec
          if (typeof processedSpec === 'string') {
            try {
              processedSpec = JSON.parse(processedSpec)
              console.log('[BUILD SPEC] Frontend - Parsed string to object:', processedSpec)
            } catch (e) {
              console.error('[BUILD SPEC] Frontend - Failed to parse spec string:', e)
              processedSpec = {}
            }
          }
          
          // 确保 spec 是对象
          if (!processedSpec || typeof processedSpec !== 'object' || Array.isArray(processedSpec)) {
            processedSpec = {}
          }
          
          // 设置处理后的数据
          setBuild({
            ...result.data,
            spec: processedSpec
          })
        } else {
          setError('配置不存在')
          setBuild(null)
        }
      } catch (err) {
        console.error('加载推荐详情失败:', err)
        setError('加载失败')
        setBuild(null)
      } finally {
        setLoading(false)
      }
    }

    if (buildId) {
      loadBuild()
    }
  }, [buildId])

  // 加载状态
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">加载中...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 错误状态：配置不存在
  if (error || !build) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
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
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">配置不存在</h1>
              <p className="text-gray-600 mb-6">抱歉，找不到该配置方案</p>
              <div className="flex gap-4 justify-center">
                <Link
                  href="/"
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  返回首页
                </Link>
                <Link
                  href="/build-center/recommended"
                  className="inline-block px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  返回配置列表
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* 返回按钮 */}
          <div className="mb-6">
            <Link
              href="/"
              className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              返回首页
            </Link>
          </div>

          {/* 配置头部 */}
          <div className="bg-white rounded-lg border border-gray-200 p-8 mb-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* 封面图片 */}
              <div className="w-full md:w-1/2">
                <div className="relative h-64 bg-gray-100 rounded-lg overflow-hidden">
                  {build.cover_image ? (
                    <img
                      src={build.cover_image}
                      alt={build.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // 图片加载失败时显示占位图
                        const target = e.target as HTMLImageElement
                        target.style.display = 'none'
                        const placeholder = target.parentElement?.querySelector('.placeholder')
                        if (placeholder) {
                          (placeholder as HTMLElement).style.display = 'flex'
                        }
                      }}
                    />
                  ) : null}
                  {/* 占位图（当没有图片或图片加载失败时显示） */}
                  <div 
                    className={`w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center ${build.cover_image ? 'hidden' : ''} placeholder`}
                  >
                    <svg className="w-16 h-16 text-white opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* 基本信息 */}
              <div className="w-full md:w-1/2">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">{build.title}</h1>

                {/* 描述 */}
                {build.description && (
                  <div className="mb-6">
                    <h3 className="font-semibold text-gray-900 mb-2">配置说明</h3>
                    <p className="text-gray-700 leading-relaxed">{build.description}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 配置清单 */}
          {(() => {
            // 检查 spec 是否有内容
            const spec = build.spec || {}
            
            // 调试日志：检查前端判断逻辑
            console.log('[BUILD SPEC] Frontend check:', {
              spec,
              specType: typeof spec,
              specIsNull: spec === null,
              specKeys: Object.keys(spec),
              specKeysLength: Object.keys(spec).length,
              hasSpec: spec && Object.keys(spec).length > 0
            })
            
            // 判断是否有 spec：至少要有 1 个键
            const hasSpec = spec && Object.keys(spec).length > 0
            
            // 检查是否有非空值
            const hasValidSpec = hasSpec && Object.values(spec).some(
              value => value && typeof value === 'string' && value.trim() !== ''
            )
            
            if (hasValidSpec) {
              return (
                <div className="bg-white rounded-lg border border-gray-200 p-8 mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">配置清单</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.entries(spec).map(([key, value]) => {
                      // 只显示非空值
                      if (!value || typeof value !== 'string' || value.trim() === '') {
                        return null
                      }
                      const label = SPEC_LABELS[key] || key
                      return (
                        <div key={key} className="flex items-start border-b border-gray-100 pb-4">
                          <span className="text-gray-600 w-24 flex-shrink-0 font-medium">{label}：</span>
                          <span className="text-gray-900 flex-1">{value}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            } else {
              return (
                <div className="bg-white rounded-lg border border-gray-200 p-8 mb-6">
                  <div className="text-center py-12">
                    <svg
                      className="w-16 h-16 mx-auto mb-4 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">配置清单未填写</h2>
                    <p className="text-gray-600 mb-4">
                      管理员尚未填写此配置的详细清单
                    </p>
                    <p className="text-sm text-gray-500">
                      未来将在此页面展示：价格计算、一键加入购物车等功能
                    </p>
                  </div>
                </div>
              )
            }
          })()}

          {/* 操作按钮 */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href="/"
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-center"
            >
              返回首页
            </Link>
            <Link
              href="/build-center/recommended"
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center"
            >
              查看更多配置
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

