'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { ProductConditionInfo, ProductCondition } from '@/types/product'

interface ProductTabsProps {
  specs: { [key: string]: string }
  conditionInfo?: ProductConditionInfo
  description: string
  features: string[]
}

/**
 * 获取成色类型的中文名称
 */
function getConditionLabel(condition: ProductCondition): string {
  switch (condition) {
    case 'new': return '全新商品'
    case 'like_new': return '开箱/准新'
    case 'refurbished': return '官方翻新'
    case 'used': return '二手商品'
    default: return '全新商品'
  }
}

/**
 * 判断是否为非新品（需要显示风险提示）
 */
function isNonNew(condition?: ProductCondition): boolean {
  return condition === 'used' || condition === 'refurbished' || condition === 'like_new'
}

export default function ProductTabs({
  specs,
  conditionInfo,
  description,
  features
}: ProductTabsProps) {
  const specEntries = Object.entries(specs)
  const condition = conditionInfo?.condition || 'new'
  const showRiskWarning = isNonNew(condition)

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardContent className="p-6">
        <Tabs defaultValue="specs" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="specs" className="text-sm">
              商品参数
            </TabsTrigger>
            <TabsTrigger value="condition" className="text-sm">
              商品状态说明
            </TabsTrigger>
            <TabsTrigger value="purchase" className="text-sm">
              购买须知
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: 商品参数 */}
          <TabsContent value="specs" className="mt-0">
            {specEntries.length > 0 ? (
              <div className="rounded-lg border">
                <Table>
                  <TableBody>
                    {specEntries.map(([key, value], index) => (
                      <TableRow key={key} className={index % 2 === 0 ? 'bg-muted/30' : ''}>
                        <TableCell className="font-medium text-muted-foreground w-1/3 py-3">
                          {key}
                        </TableCell>
                        <TableCell className="py-3">
                          {value}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <svg className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p>暂无详细规格参数</p>
              </div>
            )}

            {/* 描述和特性 */}
            {(description || features.length > 0) && (
              <div className="mt-6 pt-6 border-t space-y-4">
                {description && (
                  <div>
                    <h4 className="font-medium text-foreground mb-2">商品描述</h4>
                    <p className="text-muted-foreground text-sm whitespace-pre-line leading-relaxed">
                      {description}
                    </p>
                  </div>
                )}
                
                {features.length > 0 && (
                  <div>
                    <h4 className="font-medium text-foreground mb-2">产品特点</h4>
                    <ul className="space-y-1.5">
                      {features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <svg className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Tab 2: 商品状态说明 */}
          <TabsContent value="condition" className="mt-0 space-y-4">
            {/* 商品成色 */}
            <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30">
              <span className="text-muted-foreground">商品成色：</span>
              <Badge variant={condition === 'new' ? 'default' : condition === 'used' ? 'destructive' : 'secondary'}>
                {getConditionLabel(condition)}
              </Badge>
            </div>

            {/* 成色说明 */}
            {conditionInfo?.conditionNote && (
              <div className="p-4 rounded-lg border">
                <h4 className="font-medium text-foreground mb-2 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  使用痕迹说明
                </h4>
                <p className="text-muted-foreground text-sm">{conditionInfo.conditionNote}</p>
              </div>
            )}

            {/* 瑕疵说明 */}
            {conditionInfo?.hasDefects && (
              <Alert variant="destructive" className="bg-red-50 border-red-200">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <AlertTitle>商品存在瑕疵</AlertTitle>
                <AlertDescription>
                  {conditionInfo.defectsNote || '请仔细检查商品图片了解瑕疵情况'}
                </AlertDescription>
              </Alert>
            )}

            {/* 配件说明 */}
            {conditionInfo?.missingAccessories && (
              <Alert className="bg-amber-50 border-amber-200">
                <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <AlertTitle className="text-amber-800">配件不完整</AlertTitle>
                <AlertDescription className="text-amber-700">
                  {conditionInfo.missingAccessoriesNote || '部分配件可能缺失，请确认后购买'}
                </AlertDescription>
              </Alert>
            )}

            {/* 退换支持 */}
            <div className="flex items-center gap-3 p-4 rounded-lg border">
              <span className="text-muted-foreground">是否支持退换：</span>
              {conditionInfo?.supportReturn !== false ? (
                <Badge variant="outline" className="border-green-200 text-green-700 bg-green-50">
                  支持退换
                </Badge>
              ) : (
                <Badge variant="outline" className="border-red-200 text-red-700 bg-red-50">
                  不支持退换
                </Badge>
              )}
            </div>

            {/* 保修说明 */}
            {conditionInfo?.warrantyNote && (
              <div className="p-4 rounded-lg border">
                <h4 className="font-medium text-foreground mb-2 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  保修说明
                </h4>
                <p className="text-muted-foreground text-sm">{conditionInfo.warrantyNote}</p>
              </div>
            )}

            {/* 新品默认状态 */}
            {condition === 'new' && !conditionInfo?.conditionNote && (
              <div className="text-center py-8 text-muted-foreground">
                <svg className="w-12 h-12 mx-auto mb-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-medium text-foreground">全新正品</p>
                <p className="text-sm mt-1">商品为全新未拆封，享受官方完整保修</p>
              </div>
            )}
          </TabsContent>

          {/* Tab 3: 购买须知 */}
          <TabsContent value="purchase" className="mt-0 space-y-4">
            {/* 配送说明 */}
            <div className="p-4 rounded-lg border">
              <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                </svg>
                配送说明
              </h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500">•</span>
                  全国大部分地区支持免费配送
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500">•</span>
                  工作日下单，一般 24 小时内发货
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500">•</span>
                  偏远地区可能需要额外配送时间
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500">•</span>
                  大件商品可能需要物流送货上门
                </li>
              </ul>
            </div>

            {/* 售后说明 */}
            <div className="p-4 rounded-lg border">
              <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                售后说明
              </h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  7 天无理由退换货（商品需保持原包装完好）
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  15 天内质量问题免费换新
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  享受品牌官方质保服务
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  专业客服团队在线支持
                </li>
              </ul>
            </div>

            {/* 二手商品风险提示 - 仅二手商品显示 */}
            {showRiskWarning && (
              <Alert variant="destructive" className="bg-amber-50 border-amber-300">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <AlertTitle className="text-amber-800">
                  {condition === 'used' ? '二手商品购买须知' : condition === 'refurbished' ? '翻新商品购买须知' : '非全新商品购买须知'}
                </AlertTitle>
                <AlertDescription className="text-amber-700 space-y-2 mt-2">
                  <p>购买{getConditionLabel(condition)}前，请务必了解以下风险：</p>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>商品可能存在一定的使用痕迹或外观磨损</li>
                    <li>部分配件可能不完整，请仔细查看商品描述</li>
                    <li>保修政策可能与全新商品不同</li>
                    <li>建议收货后仔细检查，如有问题及时联系客服</li>
                    {condition === 'used' && (
                      <li className="text-red-600 font-medium">二手商品一经售出，非质量问题不支持退换</li>
                    )}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {/* 购买提示 */}
            <div className="p-4 rounded-lg bg-muted/30">
              <p className="text-sm text-muted-foreground">
                如有任何疑问，请在下单前联系客服确认。我们致力于为您提供最优质的购物体验。
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
