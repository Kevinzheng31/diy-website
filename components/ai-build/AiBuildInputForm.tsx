'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, Sparkles, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { AiBuildItem } from '@/types/aiBuild'

const PLACEHOLDER = `输入您想要玩的游戏和预算，外观期望等内容即刻为您搭配~
例如：
- 我主要玩 LOL，还有一点办公需求，预算在 800 美元，对外观没有要求
- 我希望搭建一套可以用来当小型服务器的配置，主要在 Linux 系统上运行，
  用于管理系统服务，预算在 5000 美元以内`

const motionPreset = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: 'easeOut' as const },
}

const budgetLabelMap: Record<string, string> = {
  below: '低于预算',
  close: '接近预算',
  above: '略高于预算',
}

export default function AiBuildInputForm() {
  const [input, setInput] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [builds, setBuilds] = useState<AiBuildItem[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBuilds([])

    const trimmed = input.trim()
    if (!trimmed) {
      setError('请输入您的需求')
      return
    }

    setStatus('loading')

    try {
      const res = await fetch('/api/ai/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userInput: trimmed }),
      })

      const json = await res.json()

      if (!res.ok) {
        setError(json.error || '请求失败')
        setStatus('idle')
        return
      }

      const list = json.data?.builds
      if (!Array.isArray(list) || list.length === 0) {
        setError('系统未返回有效配置')
        setStatus('idle')
        return
      }

      setBuilds(list)
      setSelectedIndex(0)
      setStatus('done')
    } catch {
      setError('网络错误，请稍后重试')
      setStatus('idle')
    }
  }

  const isLoading = status === 'loading'

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-6xl space-y-6">
      <Card className="border bg-muted/40 shadow-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-base">描述你的使用需求</CardTitle>
          <CardDescription>不需要懂硬件，越自由越好。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => setError(null)}
            placeholder={PLACEHOLDER}
            rows={6}
            disabled={isLoading}
            className={cn(
              'min-h-[120px] resize-y bg-background/70 placeholder:text-muted-foreground shadow-sm'
            )}
            aria-label="输入装机需求"
            aria-invalid={!!error}
            aria-describedby={error ? 'input-error' : undefined}
          />
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" size="lg" disabled={isLoading} className="min-w-[200px]">
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                BI Engine 正在推演装机方案…
              </span>
            ) : (
              '开始方案推演'
            )}
          </Button>
        </CardFooter>
      </Card>

      {error && (
        <Alert variant="warning" id="input-error">
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle>推演失败</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Separator />

      {isLoading && (
        <motion.div {...motionPreset} className="space-y-4" role="status">
          {[0, 1, 2].map((item) => (
            <Card key={item} className="transition-shadow hover:shadow-md">
              <CardHeader className="space-y-3">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-64" />
              </CardHeader>
              <CardContent className="space-y-3">
                {['CPU', 'GPU', 'RAM'].map((label) => (
                  <div key={label} className="rounded-md border bg-muted/30 px-3 py-3">
                    <div className="grid gap-2 sm:grid-cols-[120px_1fr_90px] sm:items-center">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-16 justify-self-end" />
                    </div>
                  </div>
                ))}
              </CardContent>
              <CardFooter className="justify-between">
                <Skeleton className="h-5 w-24" />
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-24" />
                  <Skeleton className="h-9 w-20" />
                </div>
              </CardFooter>
            </Card>
          ))}
        </motion.div>
      )}

      {!isLoading && builds.length === 0 && !error && (
        <motion.div {...motionPreset}>
          <Card className="border-dashed bg-muted/20">
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Sparkles className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">输入需求后，系统将推演多种取舍方向</p>
                <p className="text-xs text-muted-foreground">
                  方案不是模板，可多次调整与对比。
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {status === 'done' && builds.length > 0 && (
        <motion.div {...motionPreset} className="space-y-4" role="status">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">
                BI Engine 推演出 {builds.length} 种不同取舍方向
              </h3>
              <p className="text-sm text-muted-foreground">
                所有方案均可继续 DIY 调整，价格与性能取舍完全透明。
              </p>
            </div>
            <span className="text-xs text-muted-foreground">可点击卡片选择偏好方向</span>
          </div>

          <div className="space-y-4">
            {builds.map((build, index) => (
              <motion.div key={index} {...motionPreset} transition={{ duration: 0.25, ease: 'easeOut' }}>
                <Card
                  className={cn(
                    'transition-shadow hover:shadow-md',
                    selectedIndex === index && 'border-foreground/30 bg-background shadow-md'
                  )}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedIndex(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setSelectedIndex(index)
                    }
                  }}
                >
                  <CardHeader className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">{build.title}</CardTitle>
                      {build.focus && <Badge variant="secondary">{build.focus}</Badge>}
                      {build.budget_relation && (
                        <Badge variant="outline" className="text-muted-foreground">
                          {budgetLabelMap[build.budget_relation] || '预算信息'}
                        </Badge>
                      )}
                    </div>
                    {build.summary && (
                      <CardDescription className="text-sm">{build.summary}</CardDescription>
                    )}
                    <p className="text-xs text-muted-foreground">
                      这是一个可继续调整的配置路径，适合作为当前偏好起点。
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    {build.parts?.map((part, i) => (
                      <div key={i} className="rounded-md border bg-muted/30 px-3 py-3">
                        <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[120px_1fr_90px] sm:items-start">
                          <div className="text-xs font-medium text-muted-foreground">
                            {part.type}
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm font-medium">{part.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {part.brand || '品牌未指定'}
                              {part.color && part.color !== 'standard' && ` · ${part.color}`}
                              {part.quantity && part.quantity > 1 && ` · ×${part.quantity}`}
                            </p>
                            {part.note && (
                              <p className="text-xs text-muted-foreground">{part.note}</p>
                            )}
                          </div>
                          <div className="text-right text-sm font-semibold">
                            $
                            {part.total_price?.toLocaleString() ||
                              part.unit_price?.toLocaleString() ||
                              '-'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>

                  <CardFooter className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-muted-foreground">
                      总价{' '}
                      <span className="text-base font-semibold text-foreground">
                        {typeof build.subtotal === 'number'
                          ? `$${build.subtotal.toLocaleString()}`
                          : '待确认'}
                      </span>
                    </div>
                    <div className="flex w-full gap-2 sm:w-auto">
                      <Button type="button" className="flex-1 sm:flex-none">
                        选择方案
                      </Button>
                      <Button type="button" variant="outline" className="flex-1 sm:flex-none">
                        继续调整
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </form>
  )
}
