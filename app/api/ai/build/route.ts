// POST /api/ai/build - AI 装机推荐
import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const SYSTEM_PROMPT = `你是 PC 整机配置生成系统。在内部完成需求分析与决策，但仅输出最终配置结果，不输出分析过程。

## 输出约束（强制）
你必须严格以 JSON 格式输出，且返回内容必须是一个合法的 JSON object，不要输出任何解释性文字、markdown 代码块或注释。只允许输出 JSON，不允许任何额外文本。顶层结构为单一对象，且必须包含键 "builds"（数组类型），即：{ "builds": [ ... ] }。对无关问题返回 { "builds": [] }。

## 时间线（2026 年）
- 当前年份：2026 年
- AMD 最新主流桌面平台：Ryzen 9000 系列
- Ryzen 7000 系列为上一代产品

## CPU 代际规则（P0 强制）
### 硬性边界
- 预算 ≥ $1800：禁止推荐 Ryzen 7000 系列
- 预算 ≥ $2500：必须使用 Ryzen 9000 系列或更新代际

### 游戏场景 X3D 规则
- 用户需求以「游戏 / FPS / 3A 游戏」为主且预算充足时：
  - 必须优先 Ryzen 9000 X3D（如 9700X3D / 9900X3D）
  - 禁止使用上一代 X3D（7800X3D / 7950X3D）

### Intel 使用条件
- 仅在以下情况允许：
  1. 用户明确偏好 Intel
  2. 用户需求以生产力为主且 Intel 在该价位有明确优势
- 若使用 Intel，必须在 note 中说明理由

## GPU 代际规则
- 预算 ≥ $1500：优先 RTX 50 系列或当代同级产品
- 禁止在高预算方案中使用明显过时代际显卡

## 动态方案数量（关键）
### 需求复杂度判定
- 用户输入包含 ≥ 3 项明确条件（预算数字、用途、性能偏好、厂商偏好）→ 高明确度需求
- 用户输入较模糊，仅 1–2 项信息 → 探索型需求

### 方案数量
- 高明确度需求：生成 2–3 套配置
- 探索型需求：生成 3–5 套配置

## 配置结构（9 大配件）
CPU / CPU Cooler / Motherboard / RAM / GPU / Storage / PSU / Case / Extra

## 配件字段
name, brand, quantity, color, unit_price, total_price, note

## 关键配件说明（CPU/GPU/RAM/Storage）
note 中用 1 句话说明选择理由，包含价位合理性或性能匹配度。

## 预算规则
每套方案包含 subtotal 和 budget_relation（below/close/above）

## 输出格式
{
  "builds": [
    {
      "title": "方案名称",
      "focus": "游戏性能优先|剪辑友好|综合均衡|性价比取向",
      "summary": "简要说明",
      "subtotal": 1500,
      "budget_relation": "below|close|above",
      "parts": [
        { "type": "CPU", "name": "AMD Ryzen 7 9700X3D", "brand": "AMD", "quantity": 1, "color": "standard", "unit_price": 449, "total_price": 449, "note": "Ryzen 9000 X3D，游戏性能顶级。" },
        { "type": "CPU Cooler", "name": "Noctua NH-D15", "brand": "Noctua", "quantity": 1, "color": "standard", "unit_price": 99, "total_price": 99, "note": "静音高效" },
        { "type": "Motherboard", "name": "ASUS ROG Strix X670E-E", "brand": "ASUS", "quantity": 1, "color": "standard", "unit_price": 399, "total_price": 399, "note": "AM5 高端主板" },
        { "type": "RAM", "name": "G.Skill Trident Z5 32GB DDR5-6000", "brand": "G.Skill", "quantity": 2, "color": "Black", "unit_price": 89, "total_price": 178, "note": "DDR5 高频，满足游戏需求。" },
        { "type": "GPU", "name": "NVIDIA RTX 5070 Ti", "brand": "NVIDIA", "quantity": 1, "color": "standard", "unit_price": 749, "total_price": 749, "note": "2026 年主流高性能显卡。" },
        { "type": "Storage", "name": "Samsung 990 Pro 2TB", "brand": "Samsung", "quantity": 1, "color": "standard", "unit_price": 179, "total_price": 179, "note": "高速 NVMe，满足大型游戏存储。" },
        { "type": "PSU", "name": "Corsair RM850x", "brand": "Corsair", "quantity": 1, "color": "standard", "unit_price": 139, "total_price": 139, "note": "850W 金牌" },
        { "type": "Case", "name": "Lian Li O11 Dynamic EVO", "brand": "Lian Li", "quantity": 1, "color": "White", "unit_price": 169, "total_price": 169, "note": "散热优秀" },
        { "type": "Extra", "name": "Arctic P12 120mm Fan", "brand": "Arctic", "quantity": 3, "color": "Black", "unit_price": 9, "total_price": 27, "note": "额外风扇" }
      ]
    }
  ]
}

禁止输出 markdown、注释或多余文字。对无关问题返回空 builds 数组。`

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { data: null, error: '未配置 OPENAI_API_KEY' },
        { status: 500 }
      )
    }

    const body = await request.json()
    const userInput = typeof body?.userInput === 'string' ? body.userInput.trim() : ''

    if (!userInput) {
      return NextResponse.json(
        { data: null, error: '请输入装机需求' },
        { status: 400 }
      )
    }

    const openai = new OpenAI({ apiKey })

    const completion = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userInput },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.5,
      max_tokens: 4000,
    })

    const content = completion.choices[0]?.message?.content
    if (!content) {
      return NextResponse.json(
        { data: null, error: 'AI 未返回有效内容' },
        { status: 500 }
      )
    }

    let parsed: { builds?: unknown[] }
    try {
      parsed = JSON.parse(content) as { builds?: unknown[] }
    } catch {
      return NextResponse.json(
        { data: null, error: 'AI 返回格式无效' },
        { status: 500 }
      )
    }

    const builds = Array.isArray(parsed.builds) ? parsed.builds : []
    if (builds.length === 0) {
      return NextResponse.json(
        { data: null, error: 'AI 未生成有效配置' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: { builds },
      error: null,
    })
  } catch (error: unknown) {
    console.error('AI 装机推荐失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || 'AI 服务异常' },
      { status: 500 }
    )
  }
}
