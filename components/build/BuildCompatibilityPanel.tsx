'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { CompatibilityResult } from '@/core/compatibility'
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'

interface BuildCompatibilityPanelProps {
  compatibilityResults: CompatibilityResult[]
}

export default function BuildCompatibilityPanel({ compatibilityResults }: BuildCompatibilityPanelProps) {
  // 统计各级别问题数量
  const criticalCount = compatibilityResults.filter(r => r.level === 'critical').length
  const warningCount = compatibilityResults.filter(r => r.level === 'warning').length
  const infoCount = compatibilityResults.filter(r => r.level === 'info').length

  // 判断整体状态
  const getOverallStatus = () => {
    if (criticalCount > 0) return { label: '存在问题', variant: 'destructive' as const }
    if (warningCount > 0) return { label: '需要注意', variant: 'warning' as const }
    return { label: '兼容正常', variant: 'success' as const }
  }

  const overallStatus = getOverallStatus()

  // 根据级别获取图标和样式
  const getLevelConfig = (level: CompatibilityResult['level']) => {
    switch (level) {
      case 'critical':
        return {
          icon: AlertCircle,
          variant: 'destructive' as const,
          iconClass: 'text-destructive'
        }
      case 'warning':
        return {
          icon: AlertTriangle,
          variant: 'warning' as const,
          iconClass: 'text-yellow-600'
        }
      case 'info':
        return {
          icon: Info,
          variant: 'info' as const,
          iconClass: 'text-blue-600'
        }
    }
  }

  // Badge 变体映射
  const badgeVariantMap = {
    destructive: 'destructive' as const,
    warning: 'secondary' as const,
    success: 'default' as const
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold">兼容性检查</CardTitle>
          <Badge variant={badgeVariantMap[overallStatus.variant]} className={
            overallStatus.variant === 'success' 
              ? 'bg-green-100 text-green-700 hover:bg-green-100' 
              : overallStatus.variant === 'warning'
              ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100'
              : ''
          }>
            {overallStatus.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {compatibilityResults.length === 0 ? (
          <Alert variant="success">
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              系统未检测到兼容性问题，当前配置可正常使用
            </AlertDescription>
          </Alert>
        ) : (
          // 按严重程度排序显示
          [...compatibilityResults]
            .sort((a, b) => {
              const order = { critical: 0, warning: 1, info: 2 }
              return order[a.level] - order[b.level]
            })
            .map((result, index) => {
              const config = getLevelConfig(result.level)
              const Icon = config.icon
              
              return (
                <Alert key={index} variant={config.variant}>
                  <Icon className={`h-4 w-4 ${config.iconClass}`} />
                  <AlertDescription className="text-sm">
                    {result.message}
                    {result.relatedParts && result.relatedParts.length > 0 && (
                      <span className="block text-xs text-muted-foreground mt-1">
                        相关配件：{result.relatedParts.join('、')}
                      </span>
                    )}
                  </AlertDescription>
                </Alert>
              )
            })
        )}
      </CardContent>
    </Card>
  )
}
