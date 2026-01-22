/**
 * Backend 中枢服务：定时处理商品状态转换
 * 
 * 功能：
 * - 每 1 分钟扫描一次 Supabase 数据库
 * - 将满足条件的商品状态从 SCHEDULED → ON_SALE（或 SOLD_OUT）
 * 
 * 架构边界：
 * - 只使用 Supabase Service Role Key（绕过 RLS）
 * - 所有"自动发生"的状态转换只在此服务中执行
 * - 前端只读状态结果，不执行任何自动转换逻辑
 */

import cron from 'node-cron'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'crypto'

// ==========================================
// 环境变量配置
// ==========================================
const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL) {
  console.error('[ERROR] Missing SUPABASE_URL environment variable')
  process.exit(1)
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('[ERROR] Missing SUPABASE_SERVICE_ROLE_KEY environment variable')
  process.exit(1)
}

// ==========================================
// Supabase 客户端（使用 Service Role Key）
// ==========================================
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
})

// ==========================================
// 核心任务：处理定时上架商品
// ==========================================
async function processScheduledProducts(): Promise<void> {
  const startTime = Date.now()
  const timestamp = new Date().toISOString()
  
  console.log(`[${timestamp}] ==========================================`)
  console.log(`[${timestamp}] 开始执行定时任务：处理 SCHEDULED → ON_SALE`)
  console.log(`[${timestamp}] ==========================================`)

  try {
    // 调用数据库函数处理 products 表
    const { data: productsResult, error: productsError } = await supabase.rpc(
      'process_scheduled_products'
    )

    if (productsError) {
      console.error(`[${timestamp}] ❌ 处理 products 表失败:`, productsError)
      return
    }

    const productsUpdated = productsResult?.[0]?.updated_count || 0
    console.log(`[${timestamp}] ✅ products 表: 更新了 ${productsUpdated} 条记录`)

    // 调用数据库函数处理 super_deal_products 表（带审计）
    const jobRunId = randomUUID()
    const { data: dealsResult, error: dealsError } = await supabase.rpc(
      'process_scheduled_super_deals',
      { job_run_id: jobRunId }
    )

    if (dealsError) {
      console.error(`[${timestamp}] ❌ 处理 super_deal_products 表失败:`, dealsError)
      return
    }

    const dealsUpdated = dealsResult?.[0]?.updated_count || 0
    const processedRows = dealsResult?.[0]?.processed_rows || []
    
    console.log(`[${timestamp}] ✅ super_deal_products 表: 更新了 ${dealsUpdated} 条记录`)
    
    // 记录每个处理的商品详情
    if (Array.isArray(processedRows) && processedRows.length > 0) {
      console.log(`[${timestamp}] 📋 处理的商品详情:`)
      processedRows.forEach((row: any) => {
        console.log(
          `[${timestamp}]   - 商品 ID: ${row.id}, ` +
          `状态: ${row.from_status} → ${row.to_status}, ` +
          `库存: ${row.stock}`
        )
      })
    }

    const totalUpdated = productsUpdated + dealsUpdated
    const duration = Date.now() - startTime

    console.log(`[${timestamp}] ==========================================`)
    console.log(`[${timestamp}] ✅ 任务完成: 共更新 ${totalUpdated} 条记录 (耗时 ${duration}ms)`)
    console.log(`[${timestamp}] ==========================================`)
    console.log('') // 空行分隔

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error(`[${timestamp}] ❌ 任务执行异常:`, errorMessage)
    console.error(`[${timestamp}] 错误堆栈:`, error)
    console.log('') // 空行分隔
  }
}

// ==========================================
// 启动定时任务
// ==========================================
console.log('')
console.log('==========================================')
console.log('🚀 Backend 中枢服务已启动')
console.log('==========================================')
console.log(`Supabase URL: ${SUPABASE_URL}`)
console.log(`Service Role Key: ${SUPABASE_SERVICE_ROLE_KEY.substring(0, 20)}...`)
console.log('定时任务: 每 1 分钟执行一次')
console.log('==========================================')
console.log('')

// 立即执行一次（用于测试和快速响应）
console.log('⏰ 立即执行首次任务...')
processScheduledProducts().catch((error) => {
  console.error('首次任务执行失败:', error)
})

// 每 1 分钟执行一次（cron 表达式：每分钟的第 0 秒）
cron.schedule('* * * * *', () => {
  processScheduledProducts()
})

console.log('✅ 定时任务已注册: 每 1 分钟执行一次')
console.log('')
console.log('按 Ctrl+C 停止服务')
console.log('')
